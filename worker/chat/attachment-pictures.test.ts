import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { FILE_READ_MAX_BYTES } from '../../src/shared/files'
import { retryMessagePath } from '../../src/shared/sessions'
import { createHarness, type TestHarness } from '../test-support/harness'
import { attachmentFixture } from './attachment.test-support'
import {
  attachedPicture,
  namedUploads,
  pictureObjects,
  SHOT_BYTES,
} from './attachment-picture.test-support'
import { WORKSPACE_ID } from './harness.test-support'
import { chatPictureKeys } from './picture-data'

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

it('stores the picture of an attached image when its message is accepted, and no picture of a larger image or another file', async () => {
  const fixture = await attachmentFixture(harness)
  const upload = namedUploads(harness, fixture)
  const shot = await upload('shot.png', SHOT_BYTES)
  const larger = await upload(
    'larger.png',
    new Uint8Array(FILE_READ_MAX_BYTES + 1),
  )
  const notes = await upload('notes.dat', SHOT_BYTES)
  const session = await fixture.createSession()
  expect(
    (
      await fixture.sendAttachment(session.id, 'picture-message', [
        shot.id,
        larger.id,
        notes.id,
      ])
    ).status,
  ).toBe(202)
  await fixture.drainAttachments()
  expect(await attachedPicture(harness, fixture, shot.id)).toEqual({
    mediaType: 'image/png',
    bytes: SHOT_BYTES,
  })
  expect(await attachedPicture(harness, fixture, larger.id)).toBeNull()
  expect(await attachedPicture(harness, fixture, notes.id)).toBeNull()
  expect(await pictureObjects(harness)).toHaveLength(1)
  // The stored picture is a separate copy, so the upload stays for the transfer.
  expect(await fixture.bytes(shot.id)).toEqual(SHOT_BYTES)
})

it('keeps one stored picture of a file through a repeated message and Try again', async () => {
  const fixture = await attachmentFixture(harness, {
    attachmentSandboxId: async () => 'sandbox-one',
    prepareAttachments: async () => {
      throw new Error('An injected transfer failure')
    },
  })
  const shot = await namedUploads(harness, fixture)('shot.png', SHOT_BYTES)
  const session = await fixture.createSession()
  const runner = await fixture.connect()
  runner.emit({ type: 'runner.ready' })
  await fixture.drain()
  const send = () =>
    fixture.sendAttachment(session.id, 'picture-message', [shot.id])
  expect((await send()).status).toBe(202)
  await fixture.drainAttachments()
  expect(
    await fixture.chat.store.read(WORKSPACE_ID, (view) =>
      view.session(session.id),
    ),
  ).toMatchObject({ retryMessageId: 'picture-message' })
  const stored = await chatPictureKeys(harness.env.DB, {
    workspaceId: WORKSPACE_ID,
  })
  expect(stored).toHaveLength(1)
  expect((await send()).status).toBe(202)
  const retry = await fixture.fetch(
    retryMessagePath(
      fixture.org.id,
      WORKSPACE_ID,
      session.id,
      'picture-message',
    ),
    {},
  )
  expect(retry.status).toBe(202)
  expect(await retry.json()).toMatchObject({
    message: { attachments: [{ id: shot.id }] },
  })
  await fixture.drainAttachments()
  expect(
    await chatPictureKeys(harness.env.DB, { workspaceId: WORKSPACE_ID }),
  ).toEqual(stored)
  expect(await pictureObjects(harness)).toEqual(stored)
  expect(await attachedPicture(harness, fixture, shot.id)).toEqual({
    mediaType: 'image/png',
    bytes: SHOT_BYTES,
  })
  runner.disconnect()
})
