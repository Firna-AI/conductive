import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import {
  branch,
  seedTargetSessions,
} from '../chat/target-change-notes.test-support'
import { TARGET_PUBLICATION_KEY } from '../github/target-publication'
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
beforeEach(async () => {
  await f.reset()
})
afterAll(async () => {
  await f.base.dispose()
})

async function saveRetargetToken(userId: string) {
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
}

it('refuses to change a target without an open pull request when the sender is suspended during the pending note write', async () => {
  const { orgId, workspace, userId } = await f.seed()
  const { DB: db } = f.env
  const actor = f.actor(workspace.id)
  await saveRetargetToken(userId)
  f.api.branches.set('refs/heads/release/next', 'release-tip')
  f.api.pulls[2].state = 'CLOSED'
  await actor.configure({
    hooks: {
      beforeCommit: async (commit) => {
        if (commit.writes.includes(TARGET_PUBLICATION_KEY))
          await db
            .prepare('UPDATE users SET suspended_at = ? WHERE id = ?')
            .bind(TEST_TIME, userId)
            .run()
      },
    },
  })

  const result = await actor.rpc.retargetWorkspace({
    kind: 'retarget',
    orgId,
    workspaceId: workspace.id,
    senderUserId: userId,
    callerWorkspaceId: workspace.id,
    callerSessionId: 'origin-session',
    baseBranch: 'release/next',
  })
  expect(result).toMatchObject({
    ok: false,
    error: { status: 403, code: 'membership_required' },
  })
  expect(
    await db
      .prepare('SELECT base_branch FROM workspaces WHERE id = ?')
      .bind(workspace.id)
      .first('base_branch'),
  ).toBeNull()
  expect(await actor.api.storage.get(BASE_CHANGE_JOB_KEY)).toBeUndefined()
  expect(await actor.api.storage.get(TARGET_PUBLICATION_KEY)).toBeUndefined()
})

it('recovers the move and notes on the scheduled read after the call fails to save them', async () => {
  const {
    actor,
    environment,
    notes,
    open,
    closed,
    orgId,
    target,
    userId,
    workspaceId,
  } = await seedTargetSessions(f)
  await saveRetargetToken(userId)
  f.api.pulls[2].state = 'CLOSED'
  let moveSaveFailed = false
  await actor.configure({
    environment,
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
    workspaceId,
    senderUserId: userId,
    callerWorkspaceId: workspaceId,
    callerSessionId: open.id,
    baseBranch: branch,
  }
  expect(await actor.rpc.retargetWorkspace(request)).toEqual({
    ok: false,
    error: {
      status: 500,
      code: 'workspace_target_move_save_failed',
      message:
        'The target is stored. Try the same target again to move the cloud computer.',
    },
  })
  expect(moveSaveFailed).toBe(true)
  expect(await target()).toBe(branch)
  expect(await actor.api.storage.get(BASE_CHANGE_JOB_KEY)).toBeUndefined()
  expect(await actor.api.storage.get(TARGET_PUBLICATION_KEY)).toMatchObject({
    move: { target: branch },
  })
  expect(await notes()).toEqual([])

  await actor.configure({ environment })
  await actor.restart()
  await f.env.DB.prepare(
    `CREATE TRIGGER refuse_target_rewrite BEFORE UPDATE OF base_branch ON workspaces
    BEGIN SELECT RAISE(ABORT, 'Recovery must not update the target'); END`,
  ).run()
  const { alarmAt } = await actor.api.controls.snapshot()
  if (alarmAt === null) throw new Error('Missing the target recovery alarm.')
  await actor.api.controls.advance(alarmAt)
  expect(await target()).toBe(branch)
  expect(await actor.api.storage.get(BASE_CHANGE_JOB_KEY)).toMatchObject({
    target: branch,
    change: { from: 'main', to: branch },
  })
  expect(await actor.api.storage.get(TARGET_PUBLICATION_KEY)).toBeUndefined()
  expect((await notes()).map(({ event }) => event)).toMatchObject(
    [closed.id, open.id].map((sessionId) => ({
      type: 'workspace.target-changed',
      sessionId,
      baseBranch: branch,
      source: { kind: 'call', member: { id: userId } },
    })),
  )
})
