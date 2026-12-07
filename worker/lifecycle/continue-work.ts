import type { LocalWork } from '../../src/shared/workspaces'
import type { AppDependencies, AppEnv } from '../env'
import { orgProviderForAccount } from '../sandbox/client'
import { requireOrgMember } from './access'
import { continueCheckCommand, continueCheckResult } from './continue-check'
import type { ContinueJob, ContinueOptions } from './continue-types'
import {
  localWorkCommand,
  localWorkResult,
  localWorkUnavailable,
} from './local-work'
import { workspaceRepositoryLocations } from './repository-location-data'
import { repositoryLocation } from './repository-locations'
import { readWorkspace } from './workspace-data'

export async function readContinueWork(
  env: AppEnv,
  dependencies: AppDependencies,
  orgId: string,
  id: string,
  userId: string,
): Promise<LocalWork> {
  const output = await readWorkOutput(
    env,
    dependencies,
    orgId,
    id,
    userId,
    localWorkCommand,
  )
  return output === null ? emptyLocalWork() : localWorkResult(output)
}

export async function readContinueCheck(
  options: ContinueOptions,
  job: ContinueJob,
) {
  const output = await readWorkOutput(
    options.env,
    options.dependencies,
    job.binding.orgId,
    job.binding.id,
    job.member.id,
    (directory) => continueCheckCommand(directory, job.baseBranch),
  )
  return output === null
    ? { localWork: emptyLocalWork(), localCommits: undefined }
    : continueCheckResult(output)
}

function emptyLocalWork(): LocalWork {
  return { uncommittedFiles: [], unpushedCommits: 0 }
}

async function readWorkOutput(
  env: AppEnv,
  dependencies: AppDependencies,
  orgId: string,
  id: string,
  userId: string,
  command: (directory: string) => string,
): Promise<string | null> {
  await requireOrgMember(env.DB, orgId, userId)
  const row = await readWorkspace(env.DB, orgId, id)
  if (!row.sandboxId) return null
  const directory = repositoryLocation(
    await workspaceRepositoryLocations(env.DB, id),
    row.repositoryId,
  )
  const provider = await orgProviderForAccount(
    env,
    userId,
    orgId,
    dependencies.fetch,
    row.providerAccount,
  )
  const result = await provider.runCommand(row.sandboxId, command(directory))
  if (result.exitCode !== 0 || result.timedOut) throw localWorkUnavailable()
  await requireOrgMember(env.DB, orgId, userId)
  return result.stdout
}
