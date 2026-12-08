import type { QueueTurn } from '../chat/queue-turn'
import type { AppDependencies, AppEnv } from '../env'
import { HttpError } from '../http'
import { checkRepositoryBranch } from './branch-check'
import type { GitHubWorkspace } from './contracts'
import { repositoryMemberGitHub } from './member-github'
import { githubFailure } from './parsers'
import { changePullRequestBase } from './pull-client'
import { readMemberOpenPull } from './queue-pulls'

type RetargetEdit =
  | { kind: 'no-open-pull' }
  | { kind: 'matching-base' }
  | { kind: 'edited'; pullNumber: number }

const retargetForbidden = () =>
  new HttpError(
    403,
    'github_retarget_forbidden',
    'Your GitHub account needs write access to change this pull request.',
  )

const retargetRefused = () =>
  new HttpError(
    409,
    'github_retarget_refused',
    'GitHub refused the base change.',
  )

/** Check the target and the open pull request as the sender before any write. */
export async function prepareRetarget(
  env: AppEnv,
  dependencies: AppDependencies,
  workspace: GitHubWorkspace,
  senderUserId: string,
  branch: string,
) {
  const member = await repositoryMemberGitHub(
    env,
    dependencies,
    workspace,
    senderUserId,
  )
  const { fetch, token, checked, authorize } = member
  const live = await checked(() => readMemberOpenPull(fetch, token, workspace))
  if (branch !== live.defaultBranch)
    await checked(async () => {
      try {
        await checkRepositoryBranch(
          fetch,
          token,
          {
            githubId: workspace.repositoryId,
            fullName: live.fullName,
            defaultBranch: live.defaultBranch,
          },
          branch,
        )
      } catch (error) {
        if (error instanceof HttpError) throw error
        throw githubFailure()
      }
    })
  const pull = live.kind === 'open' ? live.pull : null
  if (pull && pull.base !== branch && !(await member.capabilities()).canWrite)
    throw retargetForbidden()

  return {
    authorize,
    defaultBranch: live.defaultBranch,
    write: async (outside: QueueTurn['outside']): Promise<RetargetEdit> => {
      if (!pull) return { kind: 'no-open-pull' }
      if (pull.base === branch) return { kind: 'matching-base' }
      try {
        await outside(() =>
          checked(() =>
            changePullRequestBase(
              fetch,
              token,
              live.fullName,
              pull.number,
              branch,
            ),
          ),
        )
      } catch (error) {
        if (error instanceof HttpError) {
          if (error.code === 'github_access_required') throw retargetForbidden()
          if (
            [
              'github_not_found',
              'github_conflict',
              'github_validation_failed',
            ].includes(error.code)
          )
            throw retargetRefused()
        }
        throw error
      }
      return { kind: 'edited', pullNumber: pull.number }
    },
  }
}
