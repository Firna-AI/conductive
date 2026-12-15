import { providerState } from './provider-state'
import type { AppDependencies, AppEnv } from '../env'
import { HttpError } from '../http'
import { orgProviderForAccount, providerForAccount } from '../sandbox/client'
import { readWorkspace, revokeWorkspacePreviews } from './workspace-data'
import { firstOrgAdmin } from './settings-data'
import type { DurableLifecycle } from './durable'
import type {
  LifecycleReconciliation,
  LifecycleStopResult,
  LifecycleRestoreResult,
} from './durable-types'
import type { Sandbox, SandboxProvider, StopMode } from '../sandbox/provider'
import { ProviderError } from '../sandbox/errors'
import { markTerminalRestoreEnded } from '../terminal/service'
import { workspaceAutoStopSeconds } from './idle-stop'
import { clearSandboxMemory, markSandboxMemory } from './memory-data'
import { flushSandboxDisk, sandboxStopMode } from './memory-stop'

export interface WorkspaceActionContext {
  env: AppEnv
  dependencies: AppDependencies
  orgId: string
  workspaceId: string
}

export async function workspaceActionContext(
  env: AppEnv,
  dependencies: AppDependencies,
  lifecycle: DurableLifecycle,
): Promise<WorkspaceActionContext> {
  const state = await lifecycle.read()
  if (!state)
    throw new HttpError(
      404,
      'workspace_not_found',
      'The workspace is not available.',
    )
  return {
    env,
    dependencies,
    orgId: state.orgId,
    workspaceId: state.workspaceId,
  }
}

export async function actionResources(context: WorkspaceActionContext) {
  const row = await readWorkspace(
    context.env.DB,
    context.orgId,
    context.workspaceId,
  )
  if (!row.sandboxId)
    throw new HttpError(
      409,
      'sandbox_unavailable',
      'The cloud computer is not available. Try again.',
    )
  const admin = await firstOrgAdmin(context.env.DB, context.orgId)
  if (!admin)
    throw new HttpError(404, 'org_not_found', 'The org is not available.')
  const provider = await orgProviderForAccount(
    context.env,
    admin.userId,
    context.orgId,
    context.dependencies.fetch,
    row.providerAccount,
  )
  return { row, provider, sandboxId: row.sandboxId }
}

/**
 * Stops the sandbox of the workspace. A `memory` stop keeps the running
 * programs when the provider can keep them, and the mark says so before
 * the stop, so that a lost reply loses no mark. Every other stop is cold,
 * and its mark goes first, so that the next resume boots cold.
 * `beforeStop` runs after the mark and learns whether the stop keeps memory.
 */
export async function stopWorkspaceSandbox(
  context: WorkspaceActionContext,
  requested: StopMode,
  beforeStop?: (memory: boolean) => Promise<void>,
): Promise<LifecycleStopResult> {
  const { provider, sandboxId, row } = await actionResources(context)
  const mode = sandboxStopMode(context.env, row.providerAccount, requested)
  if (mode === 'memory')
    await markSandboxMemory(
      context.env.DB,
      context.workspaceId,
      context.dependencies.now(),
    )
  else await clearSandboxMemory(context.env.DB, context.workspaceId)
  await beforeStop?.(mode === 'memory')
  if (mode === 'memory') await flushSandboxDisk(provider, sandboxId)
  const sandbox = await replyOrCurrentState(provider, sandboxId, () =>
    provider.stop(sandboxId, mode),
  )
  const status = await reconcileReply(context, sandbox)
  if (status) return status
  return 'pending'
}

export async function stopAccessDeniedWorkspaceSandbox(
  context: WorkspaceActionContext,
  sandboxId: string | null,
  providerAccount: string,
): Promise<LifecycleStopResult> {
  if (!sandboxId) return 'stopped'
  const provider = providerForAccount(
    context.env,
    context.dependencies.fetch,
    providerAccount,
  )
  let sandbox: Sandbox
  try {
    sandbox = await replyOrCurrentState(provider, sandboxId, () =>
      provider.stop(sandboxId, 'cold'),
    )
  } catch (error) {
    if (!(error instanceof ProviderError && error.kind === 'not_found'))
      throw error
    await revokeWorkspacePreviews(
      context.env.DB,
      context.workspaceId,
      context.dependencies.now(),
    )
    return 'stopped'
  }
  return (await reconcileReply(context, sandbox)) ?? 'pending'
}

export async function extendWorkspaceDeadline(
  context: WorkspaceActionContext,
): Promise<LifecycleReconciliation> {
  const { provider, sandboxId } = await actionResources(context)
  const autoStop = await workspaceAutoStopSeconds(context.env.DB)
  return reconcileReply(
    context,
    await replyOrCurrentState(provider, sandboxId, () =>
      provider.setAutoStop(sandboxId, autoStop),
    ),
  )
}

export async function reconcileWorkspaceSandbox(
  context: WorkspaceActionContext,
): Promise<LifecycleReconciliation> {
  const { provider, sandboxId } = await actionResources(context)
  return reconcileReply(context, await provider.get(sandboxId))
}

export async function checkWorkspaceRestore(
  context: WorkspaceActionContext,
): Promise<LifecycleRestoreResult> {
  const { provider, sandboxId } = await actionResources(context)
  const sandbox = await provider.get(sandboxId)
  const status = await reconcileReply(context, sandbox)
  if (status) return status
  if (providerState(sandbox.state) === 'stopping') return 'done'
  if (sandbox.hydrated === false) return 'pending'
  await markTerminalRestoreEnded(provider, sandboxId)
  return 'done'
}

/** A refused control operation can mean the computer already stopped. Read once. */
export async function replyOrCurrentState(
  provider: SandboxProvider,
  sandboxId: string,
  operation: () => Promise<Sandbox>,
): Promise<Sandbox> {
  try {
    return await operation()
  } catch (error) {
    const sandbox = await provider.get(sandboxId)
    const status = providerState(sandbox.state)
    if (status === 'stopped' || status === 'error') return sandbox
    throw error
  }
}

async function reconcileReply(
  context: WorkspaceActionContext,
  sandbox: Sandbox,
): Promise<LifecycleReconciliation> {
  const status = providerState(sandbox.state)
  if (status === 'stopped') {
    await revokeWorkspacePreviews(
      context.env.DB,
      context.workspaceId,
      context.dependencies.now(),
    )
    return 'stopped'
  }
  if (status === 'error') return 'error'
  return undefined
}
