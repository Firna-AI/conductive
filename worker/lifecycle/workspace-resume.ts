import type { WorkspaceResponse } from '../../src/shared/workspaces'
import type { AppEnv } from '../env'
import { HttpError } from '../http'
import {
  requireActiveOrg,
  requireActiveWorkspaceOwner,
} from '../data/user-access'
import { requireOrgMember } from './access'
import { readImageSettings, workspaceRepository } from './settings-data'
import { readWorkspace } from './workspace-data'
import { workspaceResponse } from './workspace-response'
import type { WorkspaceRuntime } from './workspace-runtime'
import { workspaceRepositoryLocations } from './repository-location-data'
import { retryFailedCreation } from './retry-creation'
import { creationStartBranch } from './creation-branch-data'
import type { WorkspaceStartJob } from './start-types'
import type { WorkspaceRow } from './workspace-row'

export async function resumeWorkspace(
  runtime: WorkspaceRuntime,
  orgId: string,
  workspaceId: string,
  userId: string,
): Promise<WorkspaceResponse> {
  const { env, dependencies } = runtime
  await requireActiveOrg(env.DB, orgId)
  await requireOrgMember(env.DB, orgId, userId)
  const row = await readWorkspace(env.DB, orgId, workspaceId)
  const endpoint = runtime.workspace(workspaceId)
  if (row.archivedAt !== null)
    return workspaceResponse(runtime, orgId, workspaceId)
  if (row.state !== 'stopped' && row.state !== 'error')
    return workspaceResponse(runtime, orgId, workspaceId)
  await requireActiveWorkspaceOwner(env.DB, row.ownerUserId, orgId)
  if (await retryFailedCreation(runtime, row, userId))
    return workspaceResponse(runtime, orgId, workspaceId)
  await endpoint.queueLifecycleStart(
    await resumeStartJob(
      env,
      { orgId, workspaceId, userId },
      row,
      `resume-${workspaceId}-${dependencies.randomToken()}`,
    ),
  )
  return workspaceResponse(runtime, orgId, workspaceId)
}

/** The start job that resumes the sandbox of a workspace. */
export async function resumeStartJob(
  env: AppEnv,
  target: { orgId: string; workspaceId: string; userId: string },
  row: WorkspaceRow,
  attempt: string,
): Promise<WorkspaceStartJob> {
  const { orgId, workspaceId } = target
  if (!row.sandboxId)
    throw new HttpError(
      409,
      'sandbox_unavailable',
      'The cloud computer is not available. Try again.',
    )
  const settings = await readImageSettings(env.DB, orgId)
  const repository = await workspaceRepository(env.DB, orgId, row.repositoryId)
  return {
    workspaceId,
    orgId,
    kind: 'resume',
    providerAccount: row.providerAccount,
    requestedByUserId: target.userId,
    imageName: null,
    startupScript: settings.startupScript,
    environmentCiphertext: settings.envVarsCiphertext,
    defaultBranch: repository.defaultBranch,
    baseBranch: row.baseBranch ?? undefined,
    startBranch: await creationStartBranch(env.DB, workspaceId),
    repositoryLocations: await workspaceRepositoryLocations(
      env.DB,
      workspaceId,
    ),
    turnId: row.firstTurnId,
    attempt,
    phase: 'machine',
    processId: null,
    stdoutOffset: 0,
    stderrOffset: 0,
    allocatedSandboxId: row.sandboxId,
  }
}
