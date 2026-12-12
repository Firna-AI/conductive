import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { FILE_READ_MAX_BYTES } from '../../src/shared/files'
import { WORKSPACE_RESTORE_MS } from '../../src/shared/workspaces'
import {
  createHarness,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'
import { attachmentBucket } from './attachment-record'
import { deleteChatPictures } from './picture-store'
import {
  ANSWER_KEY,
  failedPictureWrites,
  FILE_KEY,
  pictureFixture,
  pictureObject,
} from './picture.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  vi.restoreAllMocks()
  await harness.reset()
})
afterAll(async () => {
  await harness.dispose()
})

it('keeps one stored picture for each attached file and for each message and address', async () => {
  const fixture = await pictureFixture(harness)
  const first = new Uint8Array([1, 2, 3])
  expect(
    await fixture.store({ key: FILE_KEY, name: 'photo.JPG', bytes: first }),
  ).toBe('stored')
  expect(await fixture.store({ key: FILE_KEY, name: 'photo.JPG' })).toBe(
    'exists',
  )
  expect(await fixture.store({ key: ANSWER_KEY })).toBe('stored')
  expect(await fixture.store({ key: ANSWER_KEY })).toBe('exists')
  expect(
    await fixture.store({
      key: { ...ANSWER_KEY, messageId: 'agent-message-2' },
    }),
  ).toBe('stored')
  const stored = { workspaceId: 'workspace-one', storedAt: TEST_TIME }
  expect(await fixture.rows()).toEqual([
    {
      ...stored,
      objectKey: pictureObject(1),
      kind: 'attachment',
      messageId: '',
      source: 'attached-file-1',
      mediaType: 'image/jpeg',
    },
    {
      ...stored,
      objectKey: pictureObject(3),
      kind: 'answer',
      messageId: 'agent-message-1',
      source: '.context/shots/after.png',
      mediaType: 'image/png',
    },
    {
      ...stored,
      objectKey: pictureObject(5),
      kind: 'answer',
      messageId: 'agent-message-2',
      source: '.context/shots/after.png',
      mediaType: 'image/png',
    },
  ])
  expect(await fixture.objects()).toEqual([
    pictureObject(1),
    pictureObject(3),
    pictureObject(5),
  ])
  const kept = await attachmentBucket(harness.env).get(pictureObject(1))
  expect(new Uint8Array((await kept?.arrayBuffer()) ?? [])).toEqual(first)
})

it('stores only picture files up to the read limit of 5 MiB', async () => {
  const fixture = await pictureFixture(harness)
  const file = (fileId: string) => ({ kind: 'attachment', fileId }) as const
  expect(await fixture.store({ key: file('notes'), name: 'notes.txt' })).toBe(
    'not_picture',
  )
  expect(
    await fixture.store({
      key: file('large'),
      bytes: new Uint8Array(FILE_READ_MAX_BYTES + 1),
    }),
  ).toBe('too_large')
  expect(
    await fixture.store({
      key: file('largest'),
      name: 'drawing.svg',
      bytes: new Uint8Array(FILE_READ_MAX_BYTES),
    }),
  ).toBe('stored')
  expect(await fixture.rows()).toEqual([
    expect.objectContaining({ source: 'largest', mediaType: 'image/svg+xml' }),
  ])
  expect(await fixture.objects()).toEqual([pictureObject(1)])
  const largest = await attachmentBucket(harness.env).head(pictureObject(1))
  expect(largest?.size).toBe(5_242_880)
})

it('writes no object for a write that loses the race for its key', async () => {
  const fixture = await pictureFixture(harness)
  const results = await Promise.all([
    fixture.store({ key: ANSWER_KEY }),
    fixture.store({ key: ANSWER_KEY }),
  ])
  expect(results.toSorted()).toEqual(['exists', 'stored'])
  expect(await fixture.rows()).toHaveLength(1)
  expect(await fixture.objects()).toHaveLength(1)
})

it('stores nothing when the object write fails, so a later write stores the key', async () => {
  const fixture = await pictureFixture(harness)
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(
    await fixture.store(
      { key: ANSWER_KEY },
      { env: failedPictureWrites(harness.env) },
    ),
  ).toBe('failed')
  expect(warn.mock.calls).toEqual([
    [
      {
        kind: 'chat_picture_store_failed',
        message:
          'A chat picture could not be stored. Nothing was stored for it.',
      },
    ],
  ])
  expect(await fixture.rows()).toEqual([])
  expect(await fixture.objects()).toEqual([])
  expect(await fixture.store({ key: ANSWER_KEY })).toBe('stored')
  expect(await fixture.objects()).toEqual([pictureObject(2)])
})

it('deletes its object when a purge deletes its row during the write', async () => {
  const fixture = await pictureFixture(harness)
  const bucket = attachmentBucket(harness.env)
  const purging = {
    ...harness.env,
    CHAT_ATTACHMENTS: new Proxy(bucket, {
      get(target, property) {
        if (property !== 'put') return Reflect.get(target, property, target)
        return async (key: string, bytes: Uint8Array) => {
          await deleteChatPictures(
            harness.env,
            { workspaceId: fixture.workspaceId },
            async () => {},
          )
          return target.put(key, bytes)
        }
      },
    }),
  }
  expect(await fixture.store({ key: ANSWER_KEY }, { env: purging })).toBe(
    'unavailable',
  )
  expect(await fixture.rows()).toEqual([])
  expect(await fixture.objects()).toEqual([])
})

it('stores pictures until the end of Restore of a workspace of a live org', async () => {
  const fixture = await pictureFixture(harness)
  await fixture.workspace('archived')
  await fixture.workspace('removed')
  await fixture.archive('archived', TEST_TIME - WORKSPACE_RESTORE_MS + 1)
  await fixture.archive('removed', TEST_TIME - WORKSPACE_RESTORE_MS)
  const answer = (workspaceId: string) =>
    fixture.store({ workspaceId, key: ANSWER_KEY })
  expect(await answer('archived')).toBe('stored')
  expect(await answer('removed')).toBe('unavailable')
  expect(await answer('missing-workspace')).toBe('unavailable')
  expect(
    await fixture.store({
      orgId: 'another-org',
      workspaceId: 'workspace-one',
      key: ANSWER_KEY,
    }),
  ).toBe('unavailable')
  await harness.env.DB.prepare('UPDATE orgs SET deleted_at = ? WHERE id = ?')
    .bind(TEST_TIME, fixture.org.id)
    .run()
  expect(await answer('workspace-one')).toBe('unavailable')
  expect(await fixture.rows()).toEqual([
    expect.objectContaining({ workspaceId: 'archived' }),
  ])
  expect(await fixture.objects()).toEqual([pictureObject(1)])
})
