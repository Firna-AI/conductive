import { githubSummary } from '../../src/shared/github'
import { HttpError } from '../http'
import {
  saveBaseChangeJob,
  saveWorkspaceTargetChange,
} from '../lifecycle/base-change-job'
import { scopeForQueueWorkspace } from '../merge-queue/data'
import { readStackBelow, readStackPrefix } from '../merge-queue/stack-read'
import { moveWorkspaceBase, workspaceTargetChange } from './base-data'
import { GitHubReader } from './client'
import type {
  GitHubReadDependencies,
  GitHubRefresh,
  GitHubSnapshot,
  GitHubWorkspace,
} from './contracts'
import { activeWorkspace } from './data'
import { recordPullRequestMerge } from './merge-record-data'
import { hasOpenPullRequest, needsRead, tabReadKey } from './refresh-signals'
import { saveWorkspaceGitHubSummary } from './summary-data'
import { readMergeWorkspace } from './merge-access'
import {
  commitTargetPublication,
  writeTargetWithNote,
  type TargetPublication,
} from './target-publication'
import type { WorkspaceGitHubState } from './workspace-state'

// Three fresh reads, one second apart, bound GitHub's merge-state retry work.
const MERGE_STATE_RETRY_LIMIT = 3
const MERGE_STATE_RETRY_DELAY_MS = 1000

/**
 * Call inside the workspace DO. It rechecks access before reads and commits.
 * A tab read joins an equal tab read that has not ended, so the banner and
 * the checks of one load cost one GitHub read, as
 * `WorkspaceGitHubState.share` says.
 */
export function refreshWorkspace(
  db: D1Database,
  workspace: GitHubWorkspace,
  signal: GitHubRefresh,
  state: WorkspaceGitHubState,
  dependencies: GitHubReadDependencies,
): Promise<GitHubSnapshot | null> {
  const key = tabReadKey(workspace, signal)
  const read = () =>
    readAndCommit(db, workspace, signal, state, dependencies, key !== null)
  return key === null ? read() : state.share(key, read)
}

async function readAndCommit(
  db: D1Database,
  workspace: GitHubWorkspace,
  signal: GitHubRefresh,
  state: WorkspaceGitHubState,
  dependencies: GitHubReadDependencies,
  readStack: boolean,
): Promise<GitHubSnapshot | null> {
  let binding = workspace
  let queued = false
  let targetChange: TargetPublication | null = null
  const authorize = async () => {
    const current =
      signal.requireWritable && signal.userId !== undefined
        ? await readMergeWorkspace(
            db,
            workspace.orgId,
            workspace.id,
            signal.userId,
          )
        : await activeWorkspace(
            db,
            workspace.id,
            workspace.orgId,
            signal.userId,
          )
    if (
      !current ||
      current.repositoryId !== workspace.repositoryId ||
      current.installationId !== workspace.installationId ||
      current.branch !== workspace.branch
    ) {
      throw new HttpError(
        404,
        'workspace_not_found',
        'The workspace is not available.',
      )
    }
    binding = current
  }
  const copy = async (snapshot: GitHubSnapshot) => {
    if (
      snapshot.baseChange &&
      snapshot.banner.branch === binding.branch &&
      !hasOpenPullRequest(snapshot.banner)
    ) {
      const moved = await moveWorkspaceBase(db, binding, snapshot.baseChange)
      if (moved) {
        binding = moved
        await authorize()
      }
    }
    await saveWorkspaceGitHubSummary(
      db,
      { ...binding, branch: snapshot.banner.branch },
      githubSummary(snapshot.banner),
    )
    const { banner } = snapshot
    if (
      banner.state === 'merged' &&
      banner.pullRequest !== null &&
      banner.mergedAt !== null
    )
      await recordPullRequestMerge(
        db,
        {
          repositoryId: binding.repositoryId,
          number: banner.pullRequest.number,
          orgId: binding.orgId,
          workspaceId: binding.id,
          mergedAt: banner.mergedAt,
        },
        dependencies.now(),
      )
  }
  const schedule = async () => {
    const attempt = signal.retryAttempt ?? 0
    if (attempt >= MERGE_STATE_RETRY_LIMIT) return
    await authorize()
    await state.scheduleRefresh(
      {
        workspace: binding,
        signal: {
          retryAttempt: attempt + 1,
          ...(signal.userId === undefined ? {} : { userId: signal.userId }),
          ...(signal.requireWritable ? { requireWritable: true } : {}),
        },
      },
      MERGE_STATE_RETRY_DELAY_MS,
    )
  }
  return state.refresh(
    async () => {
      const previous = await state.stored()
      if (!needsRead(binding, signal, previous)) {
        if (previous?.baseChange) await copy(previous)
        return null
      }
      const token = await dependencies.token(binding)
      await authorize()
      const fetch = async (request: Request) => {
        await authorize()
        return dependencies.fetch(request)
      }
      const reader = new GitHubReader(
        { ...dependencies, fetch },
        binding,
        token,
      )
      try {
        const branches = await reader.dependenciesForBranch()
        queued = (await scopeForQueueWorkspace(db, binding)) !== null
        // An open pull request takes precedence over an older deleted-base repair.
        if (!queued && !branches.openPullRequest && previous?.baseChange)
          await copy(previous)
        const storedTarget = binding.baseBranch ?? branches.defaultBranch
        const baseBranch = branches.openPullRequest
          ? branches.baseBranch
          : storedTarget
        if (
          signal.pushBranch !== undefined &&
          signal.pushBranch !== branches.headBranch &&
          signal.pushBranch !== baseBranch &&
          signal.pushBranch !== storedTarget
        )
          return null
        const snapshot = await reader.read(branches, {
          storedBase: binding.baseBranch ?? null,
          queued,
        })
        const pull = snapshot.banner.pullRequest
        const below = await readStackBelow(
          snapshot,
          previous,
          pull && readStack
            ? () =>
                readStackPrefix(fetch, token, branches.fullName, pull.number)
            : undefined,
        )
        if (below !== undefined) snapshot.stackBelow = below
        if (
          !snapshot.banner.pullRequest &&
          !snapshot.banner.baseMoved &&
          previous?.banner.branch === binding.branch &&
          binding.baseBranch == null &&
          previous.banner.baseMoved
        )
          snapshot.banner.baseMoved = previous.banner.baseMoved
        if (signal.pushBranch === baseBranch) await schedule()
        if (
          !queued &&
          pull &&
          hasOpenPullRequest(snapshot.banner) &&
          snapshot.banner.baseBranch !==
            (binding.baseBranch ?? branches.defaultBranch)
        ) {
          await authorize()
          const move = workspaceTargetChange(
            binding,
            snapshot.banner.baseBranch,
            branches.defaultBranch,
          )
          if (move)
            targetChange = await writeTargetWithNote(
              db,
              state,
              (work) => state.change(authorize, work),
              move,
              {
                kind: 'github',
                pullRequest: { number: pull.number, url: pull.url },
              },
              { snapshot, deliveryId: signal.deliveryId },
            )
        }
        return snapshot
      } catch (error) {
        await authorize()
        if (error instanceof HttpError && error.code === 'github_pending')
          await schedule()
        throw error
      }
    },
    authorize,
    signal,
    // A receipt can replay committed state from before Continue.
    copy,
    {
      prepare: async (transaction, snapshot) => {
        if (targetChange) {
          if ((binding.baseBranch ?? null) === targetChange.move.target)
            await saveWorkspaceTargetChange(
              transaction,
              targetChange.move,
              dependencies.now(),
            )
          return commitTargetPublication(transaction, targetChange)
        }
        if (!queued && !hasOpenPullRequest(snapshot.banner))
          await saveBaseChangeJob(
            transaction,
            snapshot,
            binding,
            dependencies.now(),
          )
      },
      recover: () =>
        state.recoverTargetPublication(async () => {
          await authorize()
          return binding
        }, dependencies.now),
    },
  )
}
