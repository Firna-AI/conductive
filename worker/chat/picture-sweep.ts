import type { AppEnv } from '../env'
import { knownChatPictureKeys, sweptChatPictureKeys } from './picture-data'
import { CHAT_PICTURE_PREFIX, removeChatPictures } from './picture-store'

/** A write of a stored picture that has not finished after this time failed. */
export const CHAT_PICTURE_WRITE_LIMIT_MS = 60 * 60 * 1_000

/**
 * The sweep of the stored pictures, in the 15-minute maintenance. It
 * deletes the pictures of each workspace whose Restore has ended, also
 * without a kept cloud computer, and of each workspace that is gone, such
 * as after the org purge of the previous Worker. It also deletes each write
 * that did not finish, and each object under `chat-pictures/` without a
 * row. A failure throws, and the next sweep retries each row that remains.
 */
export async function sweepChatPictures(
  env: AppEnv,
  now: number,
): Promise<void> {
  const bucket = env.CHAT_ATTACHMENTS
  if (!bucket) return
  while (true) {
    const objectKeys = await sweptChatPictureKeys(
      env.DB,
      now,
      now - CHAT_PICTURE_WRITE_LIMIT_MS,
    )
    if (objectKeys.length === 0) break
    await removeChatPictures(env, objectKeys)
  }
  // A row exists before its object, so an object without a row is left
  // over from a failed write or a failed delete.
  let cursor: string | undefined
  do {
    const listed = await bucket.list({
      prefix: CHAT_PICTURE_PREFIX,
      cursor,
      limit: 1_000,
    })
    const objectKeys = listed.objects.map((object) => object.key)
    if (objectKeys.length === 0) return
    const known = await knownChatPictureKeys(env.DB, objectKeys)
    const orphans = objectKeys.filter((key) => !known.has(key))
    if (orphans.length > 0) await bucket.delete(orphans)
    cursor = listed.truncated ? listed.cursor : undefined
  } while (cursor)
}
