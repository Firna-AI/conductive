import { sessionLink } from '../../src/shared/session-link'
import type { QueueTurn } from '../chat/queue-turn'
import type { AppDependencies, AppEnv } from '../env'
import { workspaceTargetChange } from '../github/base-data'
import { requireGitBranchName } from '../github/branch-name'
import type {
  GitHubRefreshWorkspace,
  GitHubStateTransaction,
  GitHubWorkspace,
} from '../github/contracts'
import { readMergeWorkspace } from '../github/merge-access'
import { prepareRetarget } from '../github/retarget'
import {
  throwTargetMoveSaveFailed,
  writeTargetWithNote,
} from '../github/target-publication'
import type { WorkspaceGitHubState } from '../github/workspace-state'
import { HttpError } from '../http'
import {
  BASE_CHANGE_JOB_KEY,
  saveWorkspaceTargetChange,
  type BaseChangeJob,
} from '../lifecycle/base-change-job'
import { continueBusy } from '../lifecycle/continue-admission'
import { pendingContinue } from '../lifecycle/continue-types'
import {
  LIFECYCLE_STATE_KEY,
  type DurableLifecycleState,
} from '../lifecycle/durable-types'
import {
  pendingRepositoryChange,
  repositoryChangeBusy,
} from '../lifecycle/repository-change-types'
import type { ReceiverStorage } from '../members/receiver-storage'
import { scopeForQueueWorkspace } from '../merge-queue/data'
import { queueObject } from '../merge-queue/wake'
import type {
  ToolWorkspaceRetarget,
  ToolWorkspaceWriteResult,
} from '../tools/services'
import { memberSender } from '../tools/store'
import { scheduleWorkspaceAlarm } from './alarms'
import { requireFeatureResult } from './result'

interface RetargetPorts {
  storage: ReceiverStorage
  state: WorkspaceGitHubState
  change<T>(work: (view: GitHubStateTransaction) => Promise<T>): Promise<T>
  runLifecycle<T>(work: (turn: QueueTurn) => Promise<T>): Promise<T>
  refresh: GitHubRefreshWorkspace
  scheduleFresh(workspace: GitHubWorkspace): Promise<void>
}

const membershipRequired = () =>
  new HttpError(
    403,
    'membership_required',
    'The workspace needs a current org member.',
  )

async function checkRetargetIdle(storage: ReceiverStorage) {
  if (await pendingContinue(storage)) throw continueBusy()
  if (await pendingRepositoryChange(storage)) throw repositoryChangeBusy()
  const lifecycle =
    await storage.get<DurableLifecycleState>(LIFECYCLE_STATE_KEY)
  if (
    lifecycle?.state === 'starting' &&
    lifecycle.softwareRestartAt !== undefined
  )
    throw new HttpError(
      409,
      'workspace_restarting',
      'The software is restarting. Try again when it is ready.',
    )
}

/** Change the pull request first, then store the target and save its move. */
export async function retargetWorkspace(
  env: AppEnv,
  dependencies: AppDependencies,
  input: ToolWorkspaceRetarget,
  ports: RetargetPorts,
): Promise<ToolWorkspaceWriteResult> {
  const { orgId, workspaceId, senderUserId, baseBranch } = input
  const { storage, state } = ports
  const access = () =>
    readMergeWorkspace(env.DB, orgId, workspaceId, senderUserId)
  const retarget = state.run(async () => {
    await state.recoverTargetPublication(access, dependencies.now)
    return ports.runLifecycle(async (turn) => {
      const binding = await access()
      await checkRetargetIdle(storage)
      requireGitBranchName(baseBranch)
      const github = await turn.outside(() =>
        prepareRetarget(env, dependencies, binding, senderUserId, baseBranch),
      )
      await github.authorize()
      await checkRetargetIdle(storage)
      const queueBeforeEdit = await scopeForQueueWorkspace(env.DB, binding)
      const edit = await github.write(turn.outside)
      const workspace = await access()
      let queue = await scopeForQueueWorkspace(env.DB, workspace)
      let moveSaved = false
      if (queue === null) {
        const saved = await saveRetargetTarget(
          env,
          ports,
          input,
          workspace,
          github.defaultBranch,
          dependencies.now,
        )
        if (saved === null) {
          await access()
          queue = await scopeForQueueWorkspace(env.DB, workspace)
          if (!queue)
            throw new HttpError(
              404,
              'workspace_not_found',
              'The workspace is not available.',
            )
        }
        moveSaved = saved ?? false
      }
      const liveDefaultTarget =
        queue === null &&
        baseBranch === github.defaultBranch &&
        baseBranch !== workspace.defaultBranch
          ? baseBranch
          : undefined
      return {
        workspace,
        queue,
        queueBeforeEdit,
        edit,
        moveSaved,
        liveDefaultTarget,
      }
    })
  })
  let finalRead: GitHubWorkspace | undefined
  try {
    const outcome = await retarget
    const { workspace, queue, queueBeforeEdit, edit, moveSaved } = outcome
    if (queue && edit.kind === 'no-open-pull')
      return {
        notice:
          'The target branch did not change because the merge queue still holds this workspace. Try again after the workspace leaves the queue.',
      }
    let notice: string | undefined
    // A queue step can wait for a GitHub refresh of this workspace.
    if (
      queue &&
      edit.kind === 'matching-base' &&
      (workspace.baseBranch ?? workspace.defaultBranch) !== baseBranch
    ) {
      requireFeatureResult(await queueObject(env, queue).wakeMergeQueue(queue))
      await access()
      return {
        notice:
          'The workspace will leave the merge queue with the new base after the queue checks the pull request.',
      }
    }
    if (edit.kind === 'edited') {
      const { pullNumber } = edit
      notice = `Pull request #${pullNumber} now targets ${baseBranch}.`
      const leaveScope = queue ?? queueBeforeEdit
      if (leaveScope) {
        requireFeatureResult(
          await queueObject(env, leaveScope).wakeMergeQueue(leaveScope, {
            cause: 'base-changed',
            workspaceId,
            branch: workspace.branch,
            baseBranch,
            pullNumber,
            actorId: senderUserId,
          }),
        )
        const stillQueued = await scopeForQueueWorkspace(env.DB, workspace)
        notice += stillQueued
          ? ' The workspace will leave the merge queue after its current merge step.'
          : ' The workspace left the merge queue.'
      }
    }
    if (moveSaved || edit.kind === 'edited') {
      finalRead = workspace
      try {
        await ports.refresh(workspace, {
          userId: senderUserId,
          requireWritable: true,
        })
      } catch (error) {
        if (
          !(error instanceof HttpError) ||
          ![
            'github_unavailable',
            'github_pending',
            'github_reconnect_required',
          ].includes(error.code)
        )
          throw error
        await ports.scheduleFresh(workspace)
      }
    }
    return {
      ...(notice !== undefined && { notice }),
      ...(outcome.liveDefaultTarget !== undefined && {
        baseBranch: outcome.liveDefaultTarget,
      }),
    }
  } catch (error) {
    if (
      error instanceof HttpError &&
      error.code === 'workspace_not_found' &&
      !(await memberSender(env.DB, orgId, senderUserId))
    ) {
      if (finalRead) await ports.scheduleFresh(finalRead)
      throw membershipRequired()
    }
    throw error
  }
}

async function saveRetargetTarget(
  env: AppEnv,
  ports: RetargetPorts,
  input: ToolWorkspaceRetarget,
  workspace: GitHubWorkspace,
  defaultBranch: string,
  now: () => number,
) {
  const {
    baseBranch: branch,
    senderUserId,
    orgId,
    callerWorkspaceId,
    callerSessionId,
  } = input
  const { state, storage, change } = ports
  const target = workspace.baseBranch ?? null
  const move = workspaceTargetChange(workspace, branch, defaultBranch)
  if (move) {
    const member = await memberSender(env.DB, orgId, senderUserId)
    if (!member) throw membershipRequired()
    const saved = await writeTargetWithNote(
      env.DB,
      state,
      change,
      move,
      {
        kind: 'call',
        member,
        session: {
          id: callerSessionId,
          workspaceId: callerWorkspaceId,
          link: sessionLink(
            env.APP_ORIGIN,
            orgId,
            callerWorkspaceId,
            callerSessionId,
          ),
        },
      },
      now,
    )
    return saved ? true : null
  }

  return storage
    .transaction(async (transaction) => {
      const pending = await transaction.get<BaseChangeJob>(BASE_CHANGE_JOB_KEY)
      const pendingTarget = pending?.queueBase?.to ?? pending?.target ?? null
      if (
        pending?.binding.branch === workspace.branch &&
        pending.binding.repositoryId === workspace.repositoryId &&
        pending.binding.installationId === workspace.installationId &&
        pending.binding.fullName === workspace.fullName &&
        pending.change.to === branch &&
        pendingTarget === target
      )
        return false
      await saveWorkspaceTargetChange(
        transaction,
        {
          binding: workspace,
          target,
          // A repair has no earlier base. An empty value cannot match a stored
          // branch in a Worker that reads this job as a deleted-base move.
          change: { from: '', to: branch },
        },
        now(),
      )
      await scheduleWorkspaceAlarm(transaction)
      return true
    })
    .catch(throwTargetMoveSaveFailed)
}
