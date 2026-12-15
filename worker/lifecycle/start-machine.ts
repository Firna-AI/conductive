import { requireActiveStartUsers } from './start-access'
import { providerState } from './provider-state'
import type { AppDependencies, AppEnv } from '../env'
import { configuredProviderAccount } from '../sandbox/accounts'
import type { SandboxProvider } from '../sandbox/provider'
import type { WorkspaceRow } from './workspace-row'
import { allocateWorkspace } from './start-allocation'
import { releaseImageLease } from './image-leases'
import {
  recordRunningEnvironment,
  runningEnvironment,
} from './start-environment'
import { workspaceRepositoryLocations } from './repository-location-data'
import { workspaceEnvironmentSettings } from './settings-data'
import { sandboxEnvironment } from './sandbox-environment'
import { ensureWorkspaceToken } from './tokens'
import { WorkspaceStartError } from './workspace-start'
import type { WorkspaceLifecycleEndpoint } from './workspace-runtime'
import type {
  WorkspaceStartJob,
  WorkspaceMachinePhase,
  StartJobStorage,
} from './start-types'
import type { StartCall } from './start-guard'
import { workspaceAutoStopSeconds } from './idle-stop'
import { RESTORE_POLL_MS } from './durable-types'
import type { KeptMemory } from './memory-resume'
import {
  chooseResumeMode,
  machineStep,
  settleReadyMachine,
} from './resume-mode'

export async function advanceStartMachine(
  env: AppEnv,
  dependencies: AppDependencies,
  endpoint: WorkspaceLifecycleEndpoint,
  provider: SandboxProvider,
  row: WorkspaceRow,
  job: WorkspaceStartJob,
  storage: StartJobStorage,
  call: StartCall,
): Promise<{
  phase: WorkspaceMachinePhase
  environmentCiphertext: string | null
  keptMemory?: KeptMemory
  markRestoreEnded?: boolean
  restorePollAt?: number
} | null> {
  const sandboxId = row.sandboxId
  if (job.phase === 'machine') {
    if (job.kind === 'resume' && job.resumeMode === undefined) {
      // Before the token renews, because a revoked token boots cold.
      job.resumeMode = await call(() => chooseResumeMode(env.DB, job))
      await storage.update(job)
    }
    await ensureWorkspaceToken(
      env,
      job.workspaceId,
      dependencies.randomToken,
      dependencies.now(),
    )
    const { runtimeEnv, locations } = await call(async () => {
      const environment = await workspaceEnvironmentSettings(
        env,
        job.orgId,
        job.environmentCiphertext,
      )
      const locations =
        job.repositoryLocations ??
        (await workspaceRepositoryLocations(env.DB, job.workspaceId))
      const runtimeEnv = await sandboxEnvironment(env, {
        workspace: row,
        environment,
        locations,
        defaultBranch: job.baseBranch ?? job.defaultBranch,
        diskKeepalive: false,
      })
      return { runtimeEnv, locations }
    })
    job.repositoryLocations = locations
    const step = machineStep(job)
    await endpoint.lifecycleStep(step.id, step.label, 'running')
    if (!sandboxId) {
      await call(async () => {
        await recordRunningEnvironment(
          env.DB,
          job.workspaceId,
          job.environmentCiphertext,
          'cold',
        )
        await requireActiveStartUsers(env.DB, job)
      })
      const sandboxId = await allocateWorkspace(
        env,
        provider,
        storage,
        job,
        async () => ({
          snapshotName: job.imageName ?? undefined,
          name: row.id,
          env: runtimeEnv,
          ttlSeconds: await workspaceAutoStopSeconds(env.DB),
          idempotencyKey: job.attempt,
          labels: {
            user: row.ownerUserId,
            repository: row.repositoryId,
            workspace: row.id,
            org: row.orgId,
          },
        }),
        call,
      )
      if (!sandboxId) return null
    } else {
      job.allocatedSandboxId = sandboxId
      job.providerAccount = row.providerAccount
      await storage.update(job)
      const current = await call(() => provider.get(sandboxId))
      const status = providerState(current.state)
      if (status === 'error') throw new WorkspaceStartError(null)
      if (status === 'starting' || status === 'stopping') return null
      if (status === 'stopped') {
        const mode = job.resumeMode ?? 'cold'
        await call(async () => {
          await recordRunningEnvironment(
            env.DB,
            job.workspaceId,
            job.environmentCiphertext,
            mode,
          )
          await requireActiveStartUsers(env.DB, job)
          await provider.resume(
            sandboxId,
            runtimeEnv,
            await workspaceAutoStopSeconds(env.DB),
            mode,
          )
        })
      }
    }
    return {
      phase: 'ready',
      environmentCiphertext: await call(() =>
        runningEnvironment(env.DB, job.workspaceId),
      ),
    }
  }
  if (!sandboxId) throw new WorkspaceStartError(null)
  if (job.phase === 'ready') {
    const machine = await call(() => provider.get(sandboxId))
    const checkedAt = dependencies.now()
    const status = providerState(machine.state)
    if (status === 'stopped')
      return {
        phase: 'machine',
        environmentCiphertext: job.environmentCiphertext,
      }
    if (status === 'error') throw new WorkspaceStartError(null)
    if (status !== 'ready') return null
    if (
      job.autoStopSetAt === undefined ||
      dependencies.now() - job.autoStopSetAt >= 60_000
    ) {
      await call(async () => {
        await provider.setAutoStop(
          sandboxId,
          await workspaceAutoStopSeconds(env.DB),
        )
      })
      job.autoStopSetAt = dependencies.now()
      await storage.update(job)
    }
    if (job.kind === 'create')
      await call(() => releaseImageLease(env.DB, job.orgId, job.workspaceId))
    const settled = await call(() =>
      settleReadyMachine({
        env,
        now: dependencies.now(),
        provider,
        sandboxId,
        providerAccount: row.providerAccount,
        job,
      }),
    )
    const step = machineStep(settled)
    await endpoint.lifecycleStep(step.id, step.label, 'completed')
    const diskLine = configuredProviderAccount(
      env,
      row.providerAccount,
    ).diskLine
    return {
      phase:
        job.afterReadyPhase ?? (job.kind === 'create' ? 'fetch' : 'startup'),
      environmentCiphertext: job.environmentCiphertext,
      keptMemory: settled.keptMemory,
      markRestoreEnded: Boolean(diskLine) && machine.hydrated !== false,
      restorePollAt:
        diskLine && machine.hydrated === false
          ? checkedAt + RESTORE_POLL_MS
          : undefined,
    }
  }
  return null
}
