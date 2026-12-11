import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { WORKSPACE_RESTORE_MS } from '../../src/shared/workspaces'
import { purgeOrgRecords } from '../members/purge-data'
import { failedAttachmentDeletes } from '../test-support/attachment-r2'
import {
  createHarness,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'
import { attachmentBucket } from './attachment-record'
import { claimChatPicture } from './picture-data'
import { CHAT_PICTURE_PREFIX, readChatPicture } from './picture-store'
import { CHAT_PICTURE_WRITE_LIMIT_MS, sweepChatPictures } from './picture-sweep'
import {
  ANSWER_KEY,
  pictureFixture,
  pictureObject,
  PNG_BYTES,
} from './picture.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
})
afterAll(async () => {
  await harness.dispose()
})

it('deletes the pictures of each workspace at the end of its Restore, also without a kept cloud computer', async () => {
  const fixture = await pictureFixture(harness)
  await fixture.workspace('without-computer')
  await fixture.workspace('with-computer', 'sandbox-with-computer')
  for (const workspaceId of [
    'workspace-one',
    'without-computer',
    'with-computer',
  ])
    await fixture.store({ workspaceId, key: ANSWER_KEY })
  await fixture.archive('without-computer', TEST_TIME)
  await fixture.archive('with-computer', TEST_TIME)
  await sweepChatPictures(harness.env, TEST_TIME + WORKSPACE_RESTORE_MS - 1)
  expect(await fixture.objects()).toHaveLength(3)
  await sweepChatPictures(harness.env, TEST_TIME + WORKSPACE_RESTORE_MS)
  expect(await fixture.rows()).toEqual([
    expect.objectContaining({ workspaceId: 'workspace-one' }),
  ])
  expect(await fixture.objects()).toEqual([pictureObject(1)])
})

it('keeps each row of a failed delete until a later sweep deletes it', async () => {
  const fixture = await pictureFixture(harness)
  await fixture.store({ key: ANSWER_KEY })
  await fixture.archive(fixture.workspaceId, TEST_TIME)
  const removedAt = TEST_TIME + WORKSPACE_RESTORE_MS
  await expect(
    sweepChatPictures(failedAttachmentDeletes(harness.env), removedAt),
  ).rejects.toThrow('Injected R2 delete failure')
  expect(await fixture.rows()).toHaveLength(1)
  expect(await fixture.objects()).toEqual([pictureObject(1)])
  await sweepChatPictures(harness.env, removedAt)
  expect(await fixture.rows()).toEqual([])
  expect(await fixture.objects()).toEqual([])
})

it('deletes the pictures of an org that the previous Worker purged', async () => {
  const fixture = await pictureFixture(harness)
  await fixture.store({ key: ANSWER_KEY })
  const db = harness.env.DB
  await db.batch([
    db
      .prepare('UPDATE orgs SET deleted_at = ? WHERE id = ?')
      .bind(TEST_TIME, fixture.org.id),
    db
      .prepare(
        'INSERT INTO org_deletions (org_id, purge_started_at, lease_token, lease_until) VALUES (?, ?, ?, ?)',
      )
      .bind(fixture.org.id, TEST_TIME, 'previous-worker', TEST_TIME + 60_000),
  ])
  // The previous Worker purges the records of the org without this table.
  expect(await purgeOrgRecords(db, fixture.org.id, 'previous-worker')).toBe(
    true,
  )
  expect(await fixture.rows()).toHaveLength(1)
  await sweepChatPictures(harness.env, TEST_TIME)
  expect(await fixture.rows()).toEqual([])
  expect(await fixture.objects()).toEqual([])
})

it('deletes each object without a row and each write that did not finish', async () => {
  const fixture = await pictureFixture(harness)
  const bucket = attachmentBucket(harness.env)
  await fixture.store({ key: ANSWER_KEY })
  const unfinished = async (name: string, createdAt: number) => {
    const objectKey = `${CHAT_PICTURE_PREFIX}${name}`
    await claimChatPicture(harness.env.DB, {
      objectKey,
      orgId: fixture.org.id,
      workspaceId: fixture.workspaceId,
      key: { kind: 'attachment', fileId: name },
      mediaType: 'image/png',
      sizeBytes: PNG_BYTES.byteLength,
      createdAt,
    })
    await bucket.put(objectKey, PNG_BYTES)
    return objectKey
  }
  await unfinished('failed-write', TEST_TIME - CHAT_PICTURE_WRITE_LIMIT_MS - 1)
  const running = await unfinished(
    'running-write',
    TEST_TIME - CHAT_PICTURE_WRITE_LIMIT_MS,
  )
  await bucket.put(`${CHAT_PICTURE_PREFIX}orphan`, PNG_BYTES)
  await bucket.put('attachments/members-org/upload', PNG_BYTES)
  expect(
    await readChatPicture(
      harness.env,
      fixture.org.id,
      fixture.workspaceId,
      { kind: 'attachment', fileId: 'running-write' },
      TEST_TIME,
    ),
  ).toBeNull()
  await sweepChatPictures(harness.env, TEST_TIME)
  expect((await bucket.list()).objects.map((object) => object.key)).toEqual([
    'attachments/members-org/upload',
    pictureObject(1),
    running,
  ])
  expect((await fixture.rows()).map((row) => row.objectKey)).toEqual([
    pictureObject(1),
    running,
  ])
})
