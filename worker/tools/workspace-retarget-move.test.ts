import { afterAll, beforeAll, expect, it } from 'vitest'

import {
  createGitHubHarness,
  type GitHubTestHarness,
} from '../github/test-harness'
import { BASE_CHANGE_JOB_KEY } from '../lifecycle/base-change-job'
import { saveGitHubTokens } from '../security/github-tokens'
import { TEST_TIME } from '../test-support/harness'
import type { ToolWorkspaceRetarget } from './services'

let f: GitHubTestHarness
beforeAll(async () => {
  f = await createGitHubHarness()
})
afterAll(async () => {
  await f.base.dispose()
})

it('saves a missing move on the next call with the current target after its first save failed', async () => {
  const { orgId, workspace, userId } = await f.seed()
  const actor = f.actor(workspace.id)
  await actor.ready
  const target = () =>
    f.env.DB.prepare('SELECT base_branch FROM workspaces WHERE id = ?')
      .bind(workspace.id)
      .first('base_branch')
  await saveGitHubTokens(
    f.env,
    userId,
    {
      accessToken: 'retarget-member',
      expiresAt: null,
      refreshToken: null,
      refreshExpiresAt: null,
    },
    TEST_TIME,
  )
  f.api.branches.set('refs/heads/release/next', 'release-tip')
  f.api.pulls[2].state = 'CLOSED'
  let moveSaveFailed = false
  await actor.configure({
    hooks: {
      beforeCommit: async (commit) => {
        if (commit.writes.includes(BASE_CHANGE_JOB_KEY)) {
          moveSaveFailed = true
          throw new Error('Injected workspace move save failure.')
        }
      },
    },
  })
  const request: ToolWorkspaceRetarget = {
    kind: 'retarget',
    orgId,
    workspaceId: workspace.id,
    senderUserId: userId,
    callerWorkspaceId: workspace.id,
    callerSessionId: 'origin-session',
    baseBranch: 'release/next',
  }
  const retarget = async () => await actor.rpc.retargetWorkspace(request)
  expect(await retarget()).toEqual({
    ok: false,
    error: {
      status: 500,
      code: 'workspace_target_move_save_failed',
      message:
        'The target is stored. Try the same target again to move the cloud computer.',
    },
  })
  expect(moveSaveFailed).toBe(true)
  expect(await target()).toBe('release/next')
  expect(await actor.api.storage.get(BASE_CHANGE_JOB_KEY)).toBeUndefined()

  await actor.configure({})
  await actor.restart()
  await f.env.DB.prepare(
    `CREATE TRIGGER refuse_target_rewrite BEFORE UPDATE OF base_branch ON workspaces
    BEGIN SELECT RAISE(ABORT, 'The repeat must not update the target'); END`,
  ).run()
  expect(await retarget()).toEqual({
    ok: true,
    value: {},
  })
  expect(await target()).toBe('release/next')
  expect(await actor.api.storage.get(BASE_CHANGE_JOB_KEY)).toMatchObject({
    target: 'release/next',
    change: { to: 'release/next' },
  })
  expect(await actor.api.storage.get('alarm:baseChange')).toBe(TEST_TIME)
})
