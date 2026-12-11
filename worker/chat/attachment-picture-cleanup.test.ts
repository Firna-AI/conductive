import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { FILE_READ_MAX_BYTES } from '../../src/shared/files'
import {
  createHarness,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'
import { attachmentFixture } from './attachment.test-support'
import {
  attachedPicture,
  namedUploads,
  pictureObjects,
  recordedObjects,
  SHOT_BYTES,
  type ObjectStep,
} from './attachment-picture.test-support'
import { selectAttachmentComputer } from './attachment-owner.test-support'
import { resolveMessageAttachments } from './attachment-claims'
import { cleanupDraftAttachments } from './attachment-cleanup'
import { readAttachment } from './attachment-data'
import { attachmentBucket } from './attachment-record'
import { finishAttachmentCopies } from './attachment-transfer-cleanup'
import { markAttachmentTransferred } from './attachment-transfer-data'
import { WORKSPACE_ID } from './harness.test-support'
import { failedPictureWrites } from './picture.test-support'

const SANDBOX = 'picture-sandbox'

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

/**
 * Files of an accepted message that the cloud computer got after a good
 * start, so their uploads can go. No copy at admission ran for them, as when
 * that copy failed.
 */
async function transferredFiles(files: readonly [string, Uint8Array][]) {
  const fixture = await attachmentFixture(harness)
  await selectAttachmentComputer(harness, SANDBOX)
  await harness.env.DB.prepare("UPDATE workspaces SET state = 'ready'").run()
  const upload = namedUploads(harness, fixture)
  const ids: string[] = []
  for (const [name, bytes] of files) ids.push((await upload(name, bytes)).id)
  const { paths } = await resolveMessageAttachments(
    harness.env,
    fixture.owner.id,
    WORKSPACE_ID,
    ids,
    'picture-message',
    [],
    TEST_TIME,
  )
  const objectKeys: string[] = []
  for (const id of ids) {
    if (
      !(await markAttachmentTransferred(
        harness.env.DB,
        id,
        WORKSPACE_ID,
        SANDBOX,
        'boat',
      ))
    )
      throw new Error('The transfer of the file is not recorded.')
    const record = await readAttachment(harness.env.DB, id)
    if (!record) throw new Error('The attachment record is missing.')
    objectKeys.push(record.objectKey)
  }
  return { fixture, ids, paths, objectKeys }
}

it('deletes the upload of a transferred image only after its stored picture is written', async () => {
  const { fixture, ids, paths, objectKeys } = await transferredFiles([
    ['shot.png', SHOT_BYTES],
  ])
  const upload = objectKeys[0] ?? ''
  const steps: ObjectStep[] = []
  await finishAttachmentCopies(
    recordedObjects(harness.env, steps),
    WORKSPACE_ID,
    paths,
    SANDBOX,
  )
  expect(steps.map(({ step, key }) => [step, key])).toEqual([
    ['get', upload],
    ['put', 'picture'],
    ['put done', 'picture'],
    ['delete', upload],
  ])
  expect(await attachmentBucket(harness.env).head(upload)).toBeNull()
  expect(await readAttachment(harness.env.DB, ids[0] ?? '')).toMatchObject({
    state: 'claimed',
    bytesDeletedAt: expect.any(Number),
  })
  expect(await attachedPicture(harness, fixture, ids[0] ?? '')).toEqual({
    mediaType: 'image/png',
    bytes: SHOT_BYTES,
  })
})

it('deletes the upload of a transferred image after a failed picture copy, and stores nothing', async () => {
  const { ids, objectKeys } = await transferredFiles([['shot.png', SHOT_BYTES]])
  await cleanupDraftAttachments(failedPictureWrites(harness.env), TEST_TIME)
  expect(await readAttachment(harness.env.DB, ids[0] ?? '')).toMatchObject({
    state: 'claimed',
    bytesDeletedAt: TEST_TIME,
  })
  expect(
    await attachmentBucket(harness.env).head(objectKeys[0] ?? ''),
  ).toBeNull()
  expect(await pictureObjects(harness)).toEqual([])
})

it('reads only the uploads of picture files up to the read limit, with at most one byte more', async () => {
  const { fixture, ids, paths, objectKeys } = await transferredFiles([
    ['limit.png', new Uint8Array(FILE_READ_MAX_BYTES)],
    ['larger.png', new Uint8Array(FILE_READ_MAX_BYTES + 1)],
    ['notes.dat', SHOT_BYTES],
    ['empty.png', new Uint8Array()],
  ])
  const steps: ObjectStep[] = []
  await finishAttachmentCopies(
    recordedObjects(harness.env, steps),
    WORKSPACE_ID,
    paths,
    SANDBOX,
  )
  // R2 can refuse a range read of an empty object, so an empty upload reads
  // whole. Miniflare refuses it only for an object that one put wrote.
  expect(steps.filter(({ step }) => step === 'get')).toEqual([
    {
      step: 'get',
      key: objectKeys[0],
      options: { range: { offset: 0, length: 5_242_881 } },
    },
    { step: 'get', key: objectKeys[3], options: undefined },
  ])
  const picture = async (index: number) => {
    const stored = await attachedPicture(harness, fixture, ids[index] ?? '')
    return stored && { mediaType: stored.mediaType, size: stored.bytes.length }
  }
  expect(await picture(0)).toEqual({ mediaType: 'image/png', size: 5_242_880 })
  expect(await picture(1)).toBeNull()
  expect(await picture(2)).toBeNull()
  expect(await picture(3)).toEqual({ mediaType: 'image/png', size: 0 })
  const bucket = attachmentBucket(harness.env)
  expect(await Promise.all(objectKeys.map((key) => bucket.head(key)))).toEqual([
    null,
    null,
    null,
    null,
  ])
})
