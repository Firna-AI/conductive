import { afterEach, beforeAll, expect, it } from 'vitest'

import { agentWorkspacePaths } from '../../src/shared/agent-workspaces'
import {
  OUTER_MACHINE_ORIGIN,
  outerWorkerBundle,
} from '../chat/integration/outer-runtime.test-support'
import {
  OTHER_WORKSPACE,
  OUTER_ORG,
  OUTER_TOKEN,
} from '../chat/integration/outer-seed.test-support'
import { CONTINUE_JOB_KEY } from '../lifecycle/continue-types'
import { LIFECYCLE_STATE_KEY } from '../lifecycle/durable-types'
import { REPOSITORY_CHANGE_JOB_KEY } from '../lifecycle/repository-change-types'
import { queueId } from '../merge-queue/contracts'
import { readQueueEntries } from '../merge-queue/data'
import {
  RETARGET_BRANCH,
  RETARGET_TOKEN,
  retargetFixture,
  seedForeignRetarget,
  type RetargetFixture,
} from './workspace-retarget.test-support'

let bundle: string
let fixture: RetargetFixture | undefined
beforeAll(async () => {
  bundle = await outerWorkerBundle('worker/features/entry.test-support.ts')
})
afterEach(async () => {
  await fixture?.dispose()
})

async function expectError(
  response: { status: number; json(): Promise<unknown> },
  status: number,
  code: string,
) {
  expect(response.status).toBe(status)
  expect(await response.json()).toMatchObject({ error: { code } })
}

it('requires POST, a current member and an active turn for a workspace in the same org', async () => {
  const f = (fixture = await retargetFixture(bundle))
  await seedForeignRetarget(f.db)
  const wrongMethod = await f.runtime.dispatchFetch(
    `${OUTER_MACHINE_ORIGIN}${agentWorkspacePaths.retarget(OTHER_WORKSPACE)}`,
    {
      headers: { Authorization: `Bearer ${OUTER_TOKEN}` },
    },
  )
  expect(wrongMethod.headers.get('Allow')).toBe('POST')
  await expectError(wrongMethod, 405, 'method_not_allowed')
  await expectError(
    await f.retarget(RETARGET_BRANCH, OTHER_WORKSPACE, null),
    403,
    'calling_turn_required',
  )
  await expectError(
    await f.retarget(RETARGET_BRANCH, OTHER_WORKSPACE, 'stale-turn'),
    403,
    'calling_turn_required',
  )
  await expectError(
    await f.retarget(RETARGET_BRANCH, 'foreign-workspace'),
    404,
    'workspace_not_found',
  )
  await f.db
    .prepare(
      "DELETE FROM org_members WHERE org_id = 'chat-org' AND user_id = 'member'",
    )
    .run()
  await expectError(await f.retarget(), 403, 'membership_required')
  expect(await f.target()).toBeNull()
  expect(await f.target('foreign-workspace')).toBeNull()
  expect(f.api.requests).toEqual([])
})

it('refuses archived workspaces and running lifecycle changes before it reads GitHub', async () => {
  const f = (fixture = await retargetFixture(bundle))
  await f.db
    .prepare('UPDATE workspaces SET archived_at = 1 WHERE id = ?')
    .bind(OTHER_WORKSPACE)
    .run()
  await expectError(await f.retarget(), 409, 'workspace_archived')
  await f.db
    .prepare('UPDATE workspaces SET archived_at = NULL WHERE id = ?')
    .bind(OTHER_WORKSPACE)
    .run()
  for (const [key, value, code] of [
    [CONTINUE_JOB_KEY, {}, 'workspace_continuing'],
    [REPOSITORY_CHANGE_JOB_KEY, {}, 'workspace_repository_changing'],
    [
      LIFECYCLE_STATE_KEY,
      { state: 'starting', softwareRestartAt: 1 },
      'workspace_restarting',
    ],
  ] as const) {
    await f.targetActor.seedFeatureState({ [key]: value })
    await expectError(await f.retarget(), 409, code)
    await f.targetActor.seedFeatureState({ [key]: null })
  }
  expect(await f.target()).toBeNull()
  expect(await f.pending()).toBeUndefined()
  expect(f.api.requests).toEqual([])
})

it('refuses invalid branches, missing branches, lost repository access and an expired sign-in', async () => {
  const f = (fixture = await retargetFixture(bundle))
  await expectError(await f.retarget('bad..ref'), 400, 'invalid_input')
  await expectError(await f.retarget('missing'), 404, 'branch_not_found')
  const defaultHead = f.api.branches.get('refs/heads/main')
  if (defaultHead === undefined) throw new Error('The default ref is missing.')
  f.api.branches.delete('refs/heads/main')
  await expectError(await f.retarget('main'), 404, 'branch_not_found')
  f.api.branches.set('refs/heads/main', defaultHead)
  f.api.deniedTokens.add(RETARGET_TOKEN)
  await expectError(await f.retarget(), 403, 'github_access_required')
  await expectError(await f.retarget('main'), 403, 'github_access_required')
  await f.db
    .prepare("DELETE FROM github_connections WHERE user_id = 'member'")
    .run()
  await expectError(await f.retarget(), 401, 'github_reconnect_required')
  expect(await f.target()).toBeNull()
  expect(await f.pending()).toBeUndefined()
  expect(f.patches()).toEqual([])
})

it('changes the target without an open pull request and keeps its pending move on a repeat', async () => {
  const f = (fixture = await retargetFixture(bundle))
  f.api.pulls[2].state = 'CLOSED'
  f.api.merges.memberPermissions.set(RETARGET_TOKEN, 'READ')
  const changed = await f.retarget()
  expect(changed.status).toBe(200)
  const body = await changed.json()
  expect(body).toMatchObject({
    workspace: { id: OTHER_WORKSPACE, baseBranch: 'release/next' },
  })
  expect(body).not.toHaveProperty('notice')
  expect(await f.target()).toBe('release/next')
  const move = await f.pending()
  expect(move).toMatchObject({
    change: { from: 'main', to: 'release/next' },
    target: 'release/next',
  })
  expect((await f.retarget()).status).toBe(200)
  expect(await f.pending()).toEqual(move)
  expect(f.patches()).toEqual([])
})

it('stores the live default as null and returns its name before the repository record changes', async () => {
  const f = (fixture = await retargetFixture(bundle, 'release/next'))
  f.api.pulls[2].state = 'CLOSED'
  f.api.defaultBranch = 'trunk'
  f.api.branches.set('refs/heads/trunk', 'trunk-tip')
  const back = await f.retarget('trunk')
  expect(back.status).toBe(200)
  expect(await back.json()).toMatchObject({
    workspace: { baseBranch: 'trunk' },
  })
  expect(await f.target()).toBeNull()
  expect(await f.pending()).toMatchObject({
    target: null,
    change: { from: 'release/next', to: 'trunk' },
  })
  expect(f.patches()).toEqual([])
})

it('edits an open draft with the sender token and refreshes its base before the reply', async () => {
  const f = (fixture = await retargetFixture(bundle))
  f.api.pulls[2].isDraft = true
  const response = await f.post(agentWorkspacePaths.retarget(OTHER_WORKSPACE), {
    baseBranch: RETARGET_BRANCH,
    senderUserId: 'owner',
  })
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({
    workspace: { id: OTHER_WORKSPACE, baseBranch: 'release/next' },
    notice: 'Pull request #2 now targets release/next.',
  })
  expect(f.api.pulls[2]).toMatchObject({
    baseRefName: 'release/next',
    isDraft: true,
  })
  expect(
    f.patches().map((request) => request.headers.get('Authorization')),
  ).toEqual(['Bearer member-retarget-token'])
  expect(await f.target()).toBe('release/next')
  expect(await f.pending()).toMatchObject({ target: 'release/next' })
  const records = new Map(await f.targetActor.inspectFeatureState())
  expect(records.get('github:state')).toMatchObject({
    banner: { state: 'draft', baseBranch: 'release/next' },
  })
  const same = await f.retarget()
  expect(same.status).toBe(200)
  expect(await same.json()).not.toHaveProperty('notice')
  expect(f.patches()).toHaveLength(1)
})

it('keeps the pull request, target and pending move when GitHub refuses an edit', async () => {
  const f = (fixture = await retargetFixture(bundle))
  f.api.merges.memberPermissions.set(RETARGET_TOKEN, 'READ')
  await expectError(await f.retarget(), 403, 'github_retarget_forbidden')
  expect(f.patches()).toEqual([])
  f.api.merges.memberPermissions.set(RETARGET_TOKEN, 'WRITE')
  f.api.refusedBaseWrites.add(2)
  const refused = await f.retarget()
  expect(refused.status).toBe(409)
  expect(await refused.json()).toEqual({
    error: {
      code: 'github_retarget_refused',
      message: 'GitHub refused the base change.',
    },
  })
  expect(f.api.pulls[2].baseRefName).toBe('main')
  expect(await f.target()).toBeNull()
  expect(await f.pending()).toBeUndefined()
})

it('leaves the merge queue after an accepted base change and keeps the new base', async () => {
  const f = (fixture = await retargetFixture(bundle))
  expect((await f.queue()).status).toBe(204)
  const entries = () =>
    readQueueEntries(
      f.db,
      queueId({ orgId: OUTER_ORG, githubRepositoryId: f.api.repositoryId }),
    )
  expect((await entries()).map(({ workspaceId }) => workspaceId)).toEqual([
    OTHER_WORKSPACE,
  ])
  const changed = await f.retarget()
  expect(changed.status).toBe(200)
  expect(await changed.json()).toMatchObject({
    workspace: { baseBranch: 'release/next' },
    notice:
      'Pull request #2 now targets release/next. The workspace left the merge queue.',
  })
  expect(await entries()).toEqual([])
  expect(f.api.pulls[2].baseRefName).toBe('release/next')
  expect(f.patches()).toHaveLength(1)
  expect(await f.target()).toBe('release/next')
  expect(await f.pending()).toMatchObject({
    change: { from: 'main', to: 'release/next' },
  })
})
