import { beforeAll, expect, it, onTestFinished } from 'vitest'

import {
  OTHER_WORKSPACE,
  OUTER_REPOSITORY,
  OUTER_WORKSPACE,
} from '../chat/integration/outer-seed.test-support'
import { createPullRequestStack } from '../github/stack-client'
import { mergeFixture } from '../merge-queue/merge.test-support'
import {
  FOREIGN,
  MEMBER_TOKEN,
  OWNER_TOKEN,
  PARALLEL,
  queueBundle,
  queueFixture,
} from '../merge-queue/queue.test-support'
import {
  listQueues,
  queueToolError,
  startQueueToolTurn,
} from './merge-queue.test-support'

let bundle: string
beforeAll(async () => {
  bundle = await queueBundle()
})

it('adds a draft member stack in another workspace as the stored sender', async () => {
  const f = await queueFixture(bundle)
  onTestFinished(f.dispose)
  const write = await startQueueToolTurn(f)
  f.api.pulls[3].isDraft = true
  await createPullRequestStack(f.api.fetch, OWNER_TOKEN, f.api.fullName, [2, 3])
  f.api.requests = []

  const added = await write('add', { senderUserId: 'owner' }, OTHER_WORKSPACE)
  expect(added.status).toBe(200)
  expect(await added.json()).toMatchObject({
    repository: { id: OUTER_REPOSITORY },
    entries: [
      { place: 1, pullNumber: 2, workspace: { id: OUTER_WORKSPACE } },
      { place: 2, pullNumber: 3, workspace: { id: OTHER_WORKSPACE } },
    ],
  })
  expect((await f.entries()).map(({ queuerUserId }) => queuerUserId)).toEqual([
    'member',
    'member',
  ])
  expect(f.api.pulls[3].isDraft).toBe(false)
  const requests = await Promise.all(
    f.api.requests.map(async (request) => ({
      body: await request.clone().text(),
      auth: request.headers.get('Authorization'),
    })),
  )
  expect(requests).toContainEqual({
    body: expect.stringContaining('mutation MarkReady'),
    auth: `Bearer ${MEMBER_TOKEN}`,
  })
})

it('moves a whole unit as the sender and refuses a target outside the queue', async () => {
  const f = await queueFixture(bundle)
  onTestFinished(f.dispose)
  const write = await startQueueToolTurn(f)
  expect((await f.change('POST', PARALLEL)).status).toBe(204)
  expect((await f.change('POST', OTHER_WORKSPACE)).status).toBe(204)
  const before = await f.entries()
  await queueToolError(
    await write('move', { beforeWorkspaceId: FOREIGN }, OTHER_WORKSPACE),
    404,
    'merge_queue_entry_not_found',
  )
  expect(await f.entries()).toEqual(before)

  f.api.requests = []
  const moved = await write(
    'move',
    { beforeWorkspaceId: PARALLEL },
    OTHER_WORKSPACE,
  )
  expect(moved.status).toBe(200)
  expect(await moved.json()).toMatchObject({
    repository: { id: OUTER_REPOSITORY },
    entries: [
      { place: 1, pullNumber: 2, workspace: { id: OUTER_WORKSPACE } },
      { place: 2, pullNumber: 3, workspace: { id: OTHER_WORKSPACE } },
      { place: 3, pullNumber: 4, workspace: { id: PARALLEL } },
    ],
  })
  expect(f.api.requests.map((r) => r.headers.get('Authorization'))).toEqual([
    `Bearer ${MEMBER_TOKEN}`,
  ])
})

it('requires confirmation to remove a unit suffix and returns the empty queue after removal', async () => {
  const f = await queueFixture(bundle)
  onTestFinished(f.dispose)
  const write = await startQueueToolTurn(f)
  expect((await f.change('POST', OTHER_WORKSPACE)).status).toBe(204)
  expect((await f.change('POST', PARALLEL)).status).toBe(204)
  const before = await f.entries()
  for (const body of [{}, { removeEntriesAbove: false }]) {
    expect(
      await queueToolError(
        await write('remove', body),
        409,
        'merge_queue_removal_confirmation_required',
      ),
    ).toContain('#3')
    expect(await f.entries()).toEqual(before)
  }

  f.api.requests = []
  const removed = await write('remove', { removeEntriesAbove: true })
  expect(removed.status).toBe(200)
  expect(await removed.json()).toMatchObject({
    repository: { id: OUTER_REPOSITORY },
    entries: [{ place: 1, pullNumber: 4, workspace: { id: PARALLEL } }],
  })
  expect(f.api.requests[0]?.headers.get('Authorization')).toBe(
    `Bearer ${MEMBER_TOKEN}`,
  )
  const last = await write('remove', {}, PARALLEL)
  expect(last.status).toBe(200)
  expect(await last.json()).toEqual({
    repository: {
      id: OUTER_REPOSITORY,
      fullName: 'Codertocat/Hello-World',
      defaultBranch: 'main',
    },
    entries: [],
  })
  const listed = await listQueues(f, OUTER_REPOSITORY)
  expect(listed.status).toBe(200)
  expect(await listed.json()).toEqual({ queues: [] })
})

it('rejects missing turns, foreign workspaces, malformed inputs, and read-only senders', async () => {
  const f = await queueFixture(bundle)
  onTestFinished(f.dispose)
  const write = await startQueueToolTurn(f)
  await queueToolError(
    await write('add', {}, undefined, null),
    403,
    'calling_turn_required',
  )
  await queueToolError(
    await write('add', {}, FOREIGN),
    404,
    'workspace_not_found',
  )
  await queueToolError(
    await write('move', { beforeWorkspaceId: 3 }),
    400,
    'invalid_input',
  )
  await queueToolError(
    await write('remove', { removeEntriesAbove: 'true' }),
    400,
    'invalid_input',
  )
  await queueToolError(await write('add', []), 400, 'invalid_input')
  f.api.merges.memberPermissions.set(MEMBER_TOKEN, 'READ')
  await queueToolError(
    await write('add', {}),
    403,
    'merge_queue_write_required',
  )
  expect(await f.entries()).toEqual([])
})

it('rejects an invalid ahead count and starts a ready merge as the stored sender', async () => {
  const f = await mergeFixture(bundle)
  onTestFinished(f.dispose)
  const write = await startQueueToolTurn(f)
  await f.db.exec("UPDATE merge_queue_entries SET queuer_user_id = 'owner'")
  await queueToolError(
    await write('merge', { ahead: -1 }, f.top),
    400,
    'invalid_input',
  )
  await queueToolError(
    await write('merge', { ahead: 0 }, f.top),
    409,
    'merge_queue_not_ready',
  )
  expect(f.writes()).toHaveLength(0)

  const merged = await write('merge', { ahead: 1 }, f.top)
  expect(merged.status).toBe(202)
  expect(await merged.json()).toMatchObject({
    repository: { id: OUTER_REPOSITORY },
    entries: [
      { place: 1, pullNumber: 2, state: 'merging' },
      { place: 2, pullNumber: 3, state: 'merging' },
    ],
  })
  expect(f.writes()).toHaveLength(1)
  const [request] = f.writes()
  expect(request.headers.get('Authorization')).toBe(`Bearer ${MEMBER_TOKEN}`)
  expect(await request.clone().json()).toMatchObject({ merge_method: 'rebase' })
})
