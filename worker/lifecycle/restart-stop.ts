import type { AppDependencies, AppEnv } from '../env'
import type { SandboxProvider } from '../sandbox/provider'
import type { DurableLifecycle } from './durable'
import { RESTART_STOP_STEP } from './durable-restart'
import { providerState } from './provider-state'
import type { StartCall } from './start-guard'
import type { StartJobStorage, WorkspaceStartJob } from './start-types'
import type { TurnScopes } from './turns'
import {
  stopWorkspaceSandbox,
  workspaceActionContext,
} from './workspace-actions'
import type { WorkspaceController } from './workspace-controller-types'
import type { WorkspacePlatform } from './workspace-platform'
import { WorkspaceStartError } from './workspace-start'

/**
 * The cold stop of Restart (instabox decision 10 A). It ends each turn, each
 * service with its record, and each program, and it clears the memory mark,
 * so that the start that follows boots cold. Queued messages stay. A repeat
 * stops nothing again: a stopped sandbox answers with its state.
 */
export async function stopForRestart(input: {
  env: AppEnv
  dependencies: AppDependencies
  platform: WorkspacePlatform
  lifecycle: DurableLifecycle
  turns: TurnScopes
}): Promise<void> {
  const { env, dependencies, platform, lifecycle, turns } = input
  const context = await workspaceActionContext(env, dependencies, lifecycle)
  await stopWorkspaceSandbox(context, 'cold', async () => {
    await platform.stopped?.(context.workspaceId, true, false, false)
  })
  await turns.clear()
  await lifecycle.update((state) => ({
    ...state,
    runningSessions: [],
    runnerConnected: false,
  }))
}

/**
 * The first step of the start after Restart. Its first round runs the cold
 * stop with its cleanup once. It returns true once the provider shows the
 * sandbox stopped, and the start then resumes it cold.
 */
export async function advanceRestartStop(input: {
  endpoint: Pick<WorkspaceController, 'lifecycleStep' | 'stopForRestart'>
  provider: SandboxProvider
  sandboxId: string
  storage: StartJobStorage
  job: WorkspaceStartJob
  call: StartCall
}): Promise<boolean> {
  const { endpoint, provider, sandboxId, storage, job, call } = input
  const { id, label } = RESTART_STOP_STEP
  await endpoint.lifecycleStep(id, label, 'running')
  const status = providerState(
    (await call(() => provider.get(sandboxId))).state,
  )
  if (status === 'error') throw new WorkspaceStartError(null)
  if (job.restart === 'stop') {
    await call(() => endpoint.stopForRestart())
    await storage.update({ ...job, restart: 'stopping' })
    return false
  }
  if (status === 'stopping') return false
  if (status !== 'stopped') {
    // The sandbox still runs, so the stop did not take. Ask again.
    await call(() => endpoint.stopForRestart())
    return false
  }
  await endpoint.lifecycleStep(id, label, 'completed')
  await storage.update({ ...job, restart: 'start' })
  return true
}
