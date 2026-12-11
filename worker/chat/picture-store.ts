import type { ChatPictureKey } from '../../src/shared/chat-pictures'
import { FILE_READ_MAX_BYTES } from '../../src/shared/files'
import { pictureType } from '../../src/files/page/file-view'
import type { AppDependencies, AppEnv } from '../env'
import { warnWorker } from '../warnings'
import { attachmentBucket } from './attachment-record'
import {
  chatPictureKeys,
  claimChatPicture,
  deleteChatPictureRows,
  findChatPicture,
  finishChatPicture,
  hasChatPicture,
  type ChatPictureScope,
} from './picture-data'

/** The prefix of the stored pictures in the bucket `CHAT_ATTACHMENTS`. */
export const CHAT_PICTURE_PREFIX = 'chat-pictures/'

/** A chat picture to store. */
export interface ChatPictureWrite {
  orgId: string
  workspaceId: string
  key: ChatPictureKey
  /**
   * The file name or path whose extension gives the picture format, as
   * `pictureType` reads it: the name of an attached file, or the path of
   * the file that the image address of an answer names.
   */
  name: string
  bytes: Uint8Array
}

/**
 * The outcome of a write. `stored`: this write stored the picture.
 * `exists`: the key has a picture, or another write of the key runs.
 * `not_picture`: the name is not of a PNG, JPEG, GIF, WebP, or SVG file.
 * `too_large`: the bytes are above the read limit. `unavailable`: the
 * workspace is gone, its Restore has ended, or its org is deleted.
 * `failed`: the storage failed, and nothing is stored.
 */
export type ChatPictureWriteResult =
  'stored' | 'exists' | 'not_picture' | 'too_large' | 'unavailable' | 'failed'

/** A stored picture: the media type of its row, and its bytes. */
export interface StoredChatPicture {
  mediaType: string
  bytes: Uint8Array
}

/**
 * Stores a copy of a chat picture under a new random object key. The row
 * claims the key before the object exists, so a write that loses a race
 * writes no object, and a repeated write keeps the first picture. It never
 * throws, so a failed copy fails no turn.
 */
export async function storeChatPicture(
  env: AppEnv,
  picture: ChatPictureWrite,
  dependencies: Pick<AppDependencies, 'now' | 'randomToken'>,
): Promise<ChatPictureWriteResult> {
  const mediaType = pictureType(picture.name)
  if (mediaType === undefined) return 'not_picture'
  if (picture.bytes.byteLength > FILE_READ_MAX_BYTES) return 'too_large'
  const objectKey = `${CHAT_PICTURE_PREFIX}${dependencies.randomToken()}`
  let claimed = false
  try {
    const bucket = attachmentBucket(env)
    claimed = await claimChatPicture(env.DB, {
      objectKey,
      orgId: picture.orgId,
      workspaceId: picture.workspaceId,
      key: picture.key,
      mediaType,
      sizeBytes: picture.bytes.byteLength,
      createdAt: dependencies.now(),
    })
    if (!claimed)
      return (await hasChatPicture(env.DB, picture.workspaceId, picture.key))
        ? 'exists'
        : 'unavailable'
    await bucket.put(objectKey, picture.bytes)
    if (await finishChatPicture(env.DB, objectKey, dependencies.now()))
      return 'stored'
    // A purge or the sweep deleted the row while the object was written.
    await bucket.delete(objectKey)
    return 'unavailable'
  } catch {
    warnWorker({ kind: 'chat_picture_store_failed' })
    if (claimed) await releaseFailedWrite(env, objectKey)
    return 'failed'
  }
}

/**
 * Reads the stored picture of a key in a workspace of the org, or null when
 * it has none. A workspace has none after the end of its Restore, also
 * before the sweep deletes them. The object key comes only from the row.
 */
export async function readChatPicture(
  env: AppEnv,
  orgId: string,
  workspaceId: string,
  key: ChatPictureKey,
  now: number,
): Promise<StoredChatPicture | null> {
  const row = await findChatPicture(env.DB, orgId, workspaceId, key, now)
  if (!row) return null
  const object = await attachmentBucket(env).get(row.objectKey)
  if (!object) return null
  return {
    mediaType: row.mediaType,
    bytes: new Uint8Array(await object.arrayBuffer()),
  }
}

/**
 * Deletes each stored picture of an org or a workspace, for the purge of a
 * deleted org. A failure throws and keeps each row that remains, so that the
 * purge retries.
 */
export async function deleteChatPictures(
  env: AppEnv,
  scope: ChatPictureScope,
  renew: () => Promise<void>,
): Promise<void> {
  while (true) {
    const objectKeys = await chatPictureKeys(env.DB, scope)
    if (objectKeys.length === 0) return
    await renew()
    await removeChatPictures(env, objectKeys)
  }
}

/** Deletes the objects first and then their rows, so a failure keeps each row. */
export async function removeChatPictures(
  env: AppEnv,
  objectKeys: readonly string[],
): Promise<void> {
  await attachmentBucket(env).delete([...objectKeys])
  await deleteChatPictureRows(env.DB, objectKeys)
}

/** Lets a later write store the key. The sweep deletes what remains. */
async function releaseFailedWrite(
  env: AppEnv,
  objectKey: string,
): Promise<void> {
  try {
    await removeChatPictures(env, [objectKey])
  } catch {
    warnWorker({ kind: 'chat_picture_cleanup_retry' })
  }
}
