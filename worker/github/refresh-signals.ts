import type { GitHubBanner } from '../../src/shared/github'
import type {
  GitHubRefresh,
  GitHubSnapshot,
  GitHubWorkspace,
} from './contracts'

export function hasOpenPullRequest(banner: GitHubBanner): boolean {
  return (
    banner.pullRequest !== null &&
    banner.state !== 'merged' &&
    banner.state !== 'closed'
  )
}

/**
 * Decide from the stored state whether a webhook can change this workspace.
 * A push to the current target can matter while the banner shows an earlier base.
 * A check event that names no branch matters only to an open pull request.
 * Without stored state of the current branch, the workspace reads GitHub.
 */
export function needsRead(
  workspace: GitHubWorkspace,
  signal: GitHubRefresh,
  stored: GitHubSnapshot | undefined,
): boolean {
  const otherPush =
    signal.pushBranch !== undefined && signal.pushBranch !== workspace.branch
  if (!otherPush && !signal.openPullRequestOnly) return true
  if (stored?.banner.branch !== workspace.branch) return true
  const { banner } = stored
  const open = hasOpenPullRequest(banner)
  if (!otherPush) return open
  if (workspace.baseBranch != null)
    return signal.pushBranch === workspace.baseBranch
  const { defaultBranch } = workspace
  return (
    (open && signal.pushBranch === banner.baseBranch) ||
    (signal.pushBranch === defaultBranch &&
      (open || banner.baseBranch !== defaultBranch))
  )
}

/**
 * The key of a read that a tab of one member asks for, or null for another
 * read, such as a webhook read or a retry. Equal keys read the same thing.
 */
export function tabReadKey(
  workspace: GitHubWorkspace,
  signal: GitHubRefresh,
): string | null {
  const { userId, ...other } = signal
  if (userId === undefined || Object.keys(other).length > 0) return null
  return JSON.stringify([
    userId,
    workspace.repositoryId,
    workspace.installationId,
    workspace.fullName,
    workspace.branch,
    workspace.baseBranch ?? null,
  ])
}
