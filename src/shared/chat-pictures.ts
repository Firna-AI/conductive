import { workspacePath } from './workspaces'

/**
 * The identity of a stored chat picture in its workspace. An attached image
 * has one by its file ID. A picture of an answer has one by the ID of its
 * agent message in the chat, `messageId`, and its image address, exactly as
 * the agent wrote it, so an older answer keeps its own picture when a file
 * name is used again. That ID holds the turn and the message ID of the
 * runner, as `agentKey` gives it, because the runner can use a message ID
 * again in a later turn.
 */
export type ChatPictureKey =
  | { kind: 'attachment'; fileId: string }
  | { kind: 'answer'; messageId: string; address: string }

/**
 * The reply of a stored picture read, the one source of its format.
 * `mediaType` is the format that the Worker took from the extension of the
 * file name when it stored the picture, as `pictureType` gives it, so the
 * browser draws the picture with that type. `content` holds the bytes in
 * base64, so the browser draws the picture from a `data:` address.
 */
export interface ChatPictureResponse {
  mediaType: string
  content: string
}

/** The route of the stored pictures of a workspace, with no query. */
export function chatPicturesPath(orgId: string, workspaceId: string): string {
  return `${workspacePath(orgId, workspaceId)}/chat-pictures`
}

/** The read of one stored picture. */
export function chatPicturePath(
  orgId: string,
  workspaceId: string,
  key: ChatPictureKey,
): string {
  const query: Record<string, string> =
    key.kind === 'attachment'
      ? { kind: key.kind, file: key.fileId }
      : { kind: key.kind, message: key.messageId, address: key.address }
  return `${chatPicturesPath(orgId, workspaceId)}?${new URLSearchParams(query)}`
}

/** The key that a read names, or null when its query names no picture. */
export function readChatPictureKey(
  query: URLSearchParams,
): ChatPictureKey | null {
  const kind = query.get('kind')
  if (kind === 'attachment') {
    const fileId = query.get('file')
    return fileId ? { kind, fileId } : null
  }
  if (kind !== 'answer') return null
  const messageId = query.get('message')
  const address = query.get('address')
  return messageId && address ? { kind, messageId, address } : null
}
