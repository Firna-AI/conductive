import { storedUpload } from '../../app/dev/attachment-files'
import { json } from '../../app/dev/router'
import { toBase64 } from '../../app/screenshots/strip-metadata'
import {
  chatPicturesPath,
  readChatPictureKey,
  type ChatPictureResponse,
} from '../../shared/chat-pictures'
import { FAKE_IDS, FAKE_ORIGIN } from '../../test-support/fixtures/core'

/**
 * The stored picture read of the page, as the read route of the Worker
 * answers it, or null for each other request. An image of an answer has a
 * stored picture when the fake holds the bytes of its address, so the
 * screenshot whose read fails has none. An attached file has the stored
 * picture of its upload. Development only.
 */
export function devStoredPicture(
  owner: object,
  shots: ReadonlyMap<string, Uint8Array>,
  input: string,
): Response | null {
  const url = new URL(input, FAKE_ORIGIN)
  const route = chatPicturesPath(FAKE_IDS.org, FAKE_IDS.workspace)
  if (url.pathname !== route) return null
  const key = readChatPictureKey(url.searchParams)
  if (key?.kind === 'attachment') return storedUpload(owner, key.fileId)
  const bytes = key ? shots.get(key.address) : undefined
  if (!bytes) {
    return json({ error: { code: 'not_found', message: 'Not found.' } }, 404)
  }
  return json({
    mediaType: 'image/png',
    sizeBytes: bytes.byteLength,
    content: toBase64(bytes),
  } satisfies ChatPictureResponse)
}
