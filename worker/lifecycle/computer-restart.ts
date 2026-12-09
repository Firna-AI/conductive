import type { RestartWorkspaceResponse } from '../../src/shared/workspaces'
import {
  requireActiveOrg,
  requireActiveWorkspaceOwner,
} from '../data/user-access'
import { orgProviderForAccount } from '../sandbox/client'
import { requireOrgMember } from './access'
import { workspaceNotRunning } from './durable-restart'
import { type RestartStep, updateCheckSucceeded } from './software-restart'
import { readWorkspace } from './workspace-data'
import { resumeStartJob } from './workspace-resume'
import type { WorkspaceRuntime } from './workspace-runtime'

/**
 * Restart in the workspace header, which restarts the whole cloud
 * computer: the checks of a resume, then Starting, the download of the
 * newest release, and a start that stops the cloud computer cold and
 * resumes it cold. That start has the time limit of each start, because it
 * is a resume. A failed stop or start shows the error state, whose Try
 * again resumes the workspace. A turn that runs does not refuse the
 * restart.
 */
export async function restartWorkspaceComputer(input: {
  runtime: WorkspaceRuntime
  orgId: string
  workspaceId: string
  userId: string
  step(step: RestartStep): Promise<void>
}): Promise<RestartWorkspaceResponse> {
  const { orgId, workspaceId, userId } = input
  const { env, dependencies } = input.runtime
  await requireActiveOrg(env.DB, orgId)
  await requireOrgMember(env.DB, orgId, userId)
  const row = await readWorkspace(env.DB, orgId, workspaceId)
  const sandboxId = row.sandboxId
  if (row.archivedAt !== null || !sandboxId) throw workspaceNotRunning()
  await requireActiveWorkspaceOwner(env.DB, row.ownerUserId, orgId)
  const provider = await orgProviderForAccount(
    env,
    userId,
    orgId,
    dependencies.fetch,
    row.providerAccount,
  )
  const job = await resumeStartJob(
    env,
    { orgId, workspaceId, userId },
    row,
    `restart-${workspaceId}-${dependencies.randomToken()}`,
  )
  await input.step('computer')
  let admitted = false
  try {
    const checked = await updateCheckSucceeded((command) =>
      provider.runCommand(sandboxId, command),
    )
    admitted = await input.runtime
      .workspace(workspaceId)
      .queueLifecycleStart({ ...job, restart: 'stop' }, { kind: 'restart' })
    if (admitted) return { updateCheck: checked ? 'ok' : 'failed' }
  } finally {
    if (!admitted) await input.step('fail')
  }
  throw workspaceNotRunning()
}
