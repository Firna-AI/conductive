import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import type { User } from '../../src/shared/api'
import type { FirstWorkspaceMessage } from '../lifecycle/workspace-runtime'
import { deleteProvisionalWorkspace } from '../lifecycle/workspace-data'
import { seedWorkspace } from '../members/members-test-support'
import {
  createHarness,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'
import { attachmentFixture, FILE_BYTES } from './attachment.test-support'
import {
  attachedPicture,
  namedUploads,
  SHOT_BYTES,
} from './attachment-picture.test-support'
import { readAttachment } from './attachment-data'
import { expireClaimedAttachment } from './attachment-cleanup'
import { CLAUDE, WORKSPACE_ID } from './harness.test-support'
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
async function firstMessage(
  orgId: string,
  userId: string,
  workspaceId: string,
  attachmentId: string,
): Promise<FirstWorkspaceMessage> {
  await harness.env.DB.prepare(
    `INSERT INTO workspace_runtime
    (workspace_id, org_id, created_by_user_id, session_id, first_turn_id, agent, model, effort, first_message_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      workspaceId,
      orgId,
      userId,
      `${workspaceId}-session`,
      `${workspaceId}-turn`,
      CLAUDE.agent,
      CLAUDE.model,
      CLAUDE.effort,
      'stable-first-message',
    )
    .run()
  await harness.env.DB.prepare(
    `INSERT INTO workspace_creation_attempts
    (workspace_id, org_id, sender_user_id, first_message_id, created_at) VALUES (?, ?, ?, ?, ?)`,
  )
    .bind(workspaceId, orgId, userId, 'stable-first-message', TEST_TIME)
    .run()
  const sender = await harness.env.DB.prepare(
    `SELECT id, github_id AS githubId, github_login AS githubLogin,
    display_name AS displayName, avatar_url AS avatarUrl FROM users WHERE id = ?`,
  )
    .bind(userId)
    .first<User>()
  if (!sender) throw new Error('The sender is missing.')
  return {
    workspaceId,
    sessionId: `${workspaceId}-session`,
    turnId: `${workspaceId}-turn`,
    sender,
    request: {
      id: 'stable-first-message',
      text: 'Use my file',
      attachmentIds: [attachmentId],
      choice: CLAUDE,
    },
  }
}
it('admits a first-message file before a computer exists and replays acceptance before another claim', async () => {
  const fixture = await attachmentFixture(harness, { captureRepository: false })
  const file = await fixture.upload(FILE_BYTES, {
    type: 'new-workspace',
    messageId: 'stable-first-message',
  })
  const first = await firstMessage(
    fixture.org.id,
    fixture.owner.id,
    WORKSPACE_ID,
    file.id,
  )
  const accepted = await fixture.chat.runLifecycle(() =>
    fixture.chat.acceptFirstMessage(first),
  )
  expect(accepted).toMatchObject({
    id: first.request.id,
    attachments: [file],
    state: 'queued',
  })
  expect(await readAttachment(harness.env.DB, file.id)).toMatchObject({
    state: 'claimed',
    claimedWorkspaceId: WORKSPACE_ID,
  })
  const before = await fixture.actor.api.controls.eventNumber(WORKSPACE_ID)
  await harness.env.DB.prepare(
    "UPDATE chat_attachments SET state = 'deleting' WHERE id = ?",
  )
    .bind(file.id)
    .run()
  expect(
    await fixture.chat.runLifecycle(() =>
      fixture.chat.acceptFirstMessage(first),
    ),
  ).toEqual(accepted)
  expect(await fixture.actor.api.controls.eventNumber(WORKSPACE_ID)).toBe(
    before,
  )
})
it('stores the picture of an image of the first message of a new workspace', async () => {
  const fixture = await attachmentFixture(harness, { captureRepository: false })
  const shot = await namedUploads(harness, fixture)('shot.png', SHOT_BYTES, {
    type: 'new-workspace',
    messageId: 'stable-first-message',
  })
  const first = await firstMessage(
    fixture.org.id,
    fixture.owner.id,
    WORKSPACE_ID,
    shot.id,
  )
  await fixture.chat.runLifecycle(() => fixture.chat.acceptFirstMessage(first))
  await fixture.drainAttachments()
  expect(await attachedPicture(harness, fixture, shot.id)).toEqual({
    mediaType: 'image/png',
    bytes: SHOT_BYTES,
  })
})
it('retains a removed workspace file for a new attempt and fences cleanup of the old claim', async () => {
  const fixture = await attachmentFixture(harness, { captureRepository: false })
  const file = await fixture.upload(FILE_BYTES, {
    type: 'new-workspace',
    messageId: 'stable-first-message',
  })
  const first = await firstMessage(
    fixture.org.id,
    fixture.owner.id,
    WORKSPACE_ID,
    file.id,
  )
  await fixture.chat.runLifecycle(() => fixture.chat.acceptFirstMessage(first))
  const old = await readAttachment(harness.env.DB, file.id)
  if (!old) throw new Error('The claim is missing.')
  await harness.env.DB.prepare(
    "UPDATE workspace_creation_attempts SET state = 'failed' WHERE workspace_id = ?",
  )
    .bind(WORKSPACE_ID)
    .run()
  await deleteProvisionalWorkspace(harness.env.DB, fixture.org.id, WORKSPACE_ID)
  await seedWorkspace(harness, fixture.org, first.sender, 'new-attempt', 'repo')
  const retry = await firstMessage(
    fixture.org.id,
    fixture.owner.id,
    'new-attempt',
    file.id,
  )
  const retryActor = harness.native.actor('new-attempt')
  await retryActor.configure({
    callbacks: { prepareAttachments: async () => null },
  })
  await retryActor.api.controls.setTime(TEST_TIME + 1)
  const chat = retryActor.api.chat
  expect(
    await chat.runLifecycle(() => chat.acceptFirstMessage(retry)),
  ).toMatchObject({ attachments: [file] })
  await fixture.chat.runLifecycle(() =>
    expireClaimedAttachment(
      harness.env,
      fixture.chat.store,
      WORKSPACE_ID,
      fixture.org.id,
      file.id,
      old.revision,
      TEST_TIME + 604800000,
    ),
  )
  expect(await readAttachment(harness.env.DB, file.id)).toMatchObject({
    claimedWorkspaceId: 'new-attempt',
  })
  const current = await readAttachment(harness.env.DB, file.id)
  if (!current) throw new Error('The new claim is missing.')
  await chat.runLifecycle(() =>
    expireClaimedAttachment(
      harness.env,
      chat.store,
      'new-attempt',
      fixture.org.id,
      file.id,
      current.revision,
      TEST_TIME + 604800000,
    ),
  )
  expect(await fixture.bytes(file.id)).toEqual(FILE_BYTES)
})
it('expires a removed workspace draft at its original upload deadline', async () => {
  const fixture = await attachmentFixture(harness, { captureRepository: false })
  const file = await fixture.upload(FILE_BYTES, {
    type: 'new-workspace',
    messageId: 'stable-first-message',
  })
  const first = await firstMessage(
    fixture.org.id,
    fixture.owner.id,
    WORKSPACE_ID,
    file.id,
  )
  await fixture.chat.runLifecycle(() => fixture.chat.acceptFirstMessage(first))
  await harness.env.DB.prepare(
    "UPDATE workspace_creation_attempts SET state = 'failed' WHERE workspace_id = ?",
  )
    .bind(WORKSPACE_ID)
    .run()
  await deleteProvisionalWorkspace(harness.env.DB, fixture.org.id, WORKSPACE_ID)
  const record = await readAttachment(harness.env.DB, file.id)
  if (!record) throw new Error('The claim is missing.')
  await fixture.chat.runLifecycle(() =>
    expireClaimedAttachment(
      harness.env,
      fixture.chat.store,
      WORKSPACE_ID,
      fixture.org.id,
      file.id,
      record.revision,
      TEST_TIME + 604799999,
    ),
  )
  expect(await fixture.bytes(file.id)).toEqual(FILE_BYTES)
  await fixture.chat.runLifecycle(() =>
    expireClaimedAttachment(
      harness.env,
      fixture.chat.store,
      WORKSPACE_ID,
      fixture.org.id,
      file.id,
      record.revision,
      TEST_TIME + 604800000,
    ),
  )
  expect(await readAttachment(harness.env.DB, file.id)).toBeNull()
})
