import type { ChatPictureKey } from '../../src/shared/chat-pictures'
import type { AppEnv } from '../env'
import { memberFixture, seedWorkspace } from '../members/members-test-support'
import { TEST_TIME, type TestHarness } from '../test-support/harness'
import { attachmentBucket } from './attachment-record'
import {
  CHAT_PICTURE_PREFIX,
  storeChatPicture,
  type ChatPictureWrite,
} from './picture-store'

/** The first four bytes of a PNG file. Their base64 text is `iVBORw==`. */
export const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47])

export const ANSWER_KEY = {
  kind: 'answer',
  messageId: 'agent-message-1',
  address: '.context/shots/after.png',
} as const satisfies ChatPictureKey

export const FILE_KEY = {
  kind: 'attachment',
  fileId: 'attached-file-1',
} as const satisfies ChatPictureKey

/** Fails each write of an object, as an R2 outage does. */
export function failedPictureWrites(env: AppEnv): AppEnv {
  return {
    ...env,
    CHAT_ATTACHMENTS: new Proxy(attachmentBucket(env), {
      get(target, property) {
        if (property === 'put')
          return async () => {
            throw new Error('Injected R2 put failure')
          }
        return Reflect.get(target, property, target)
      },
    }),
  }
}

/**
 * The org `members-org` with its admin, member, and other users, and the
 * workspace `workspace-one` without a kept cloud computer. Each write gets
 * the object name `picture-<number>` in order.
 */
export async function pictureFixture(harness: TestHarness) {
  const members = await memberFixture(harness)
  const workspaceId = await seedWorkspace(
    harness,
    members.org,
    members.admin.user,
    'workspace-one',
    undefined,
    null,
  )
  let sequence = 0
  const store = (
    picture: Partial<ChatPictureWrite> & Pick<ChatPictureWrite, 'key'>,
    options: { env?: AppEnv; now?: number } = {},
  ) =>
    storeChatPicture(
      options.env ?? harness.env,
      {
        orgId: members.org.id,
        workspaceId,
        name: 'after.png',
        bytes: PNG_BYTES,
        ...picture,
      },
      {
        now: () => options.now ?? TEST_TIME,
        randomToken: () => `picture-${++sequence}`,
      },
    )
  const workspace = (id: string, sandboxId: string | null = null) =>
    seedWorkspace(
      harness,
      members.org,
      members.admin.user,
      id,
      undefined,
      sandboxId,
    )
  const archive = (id: string, archivedAt: number) =>
    harness.env.DB.prepare(
      "UPDATE workspaces SET archived_at = ?, state = 'archived' WHERE id = ?",
    )
      .bind(archivedAt, id)
      .run()
  const rows = async () =>
    (
      await harness.env.DB.prepare(
        `SELECT object_key AS objectKey, workspace_id AS workspaceId, kind,
         message_id AS messageId, source, media_type AS mediaType,
         size_bytes AS sizeBytes, stored_at AS storedAt
         FROM chat_pictures ORDER BY object_key`,
      ).all()
    ).results
  const objects = async () =>
    (
      await attachmentBucket(harness.env).list({ prefix: CHAT_PICTURE_PREFIX })
    ).objects.map((object) => object.key)
  return { ...members, workspaceId, store, workspace, archive, rows, objects }
}

/** The object key of the write with this number in a picture fixture. */
export function pictureObject(number: number): string {
  return `${CHAT_PICTURE_PREFIX}picture-${number}`
}
