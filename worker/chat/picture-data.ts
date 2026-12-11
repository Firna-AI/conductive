import type { ChatPictureKey } from '../../src/shared/chat-pictures'
import { WORKSPACE_RESTORE_MS } from '../../src/shared/workspaces'

/** A new row of `chat_pictures`: the claim of a write that runs. */
export interface ChatPictureClaim {
  objectKey: string
  orgId: string
  workspaceId: string
  key: ChatPictureKey
  mediaType: string
  sizeBytes: number
  createdAt: number
}

/** The stored pictures of one org or of one workspace. */
export type ChatPictureScope = { orgId: string } | { workspaceId: string }

const BATCH = 100

/** The columns of a key. An attached image has an empty message ID. */
function keyColumns(key: ChatPictureKey): [string, string, string] {
  return key.kind === 'attachment'
    ? [key.kind, '', key.fileId]
    : [key.kind, key.messageId, key.address]
}

/** A workspace whose Restore has not ended, as `workspaceRemovedAt` says. */
const NOT_REMOVED = '(w.archived_at IS NULL OR w.archived_at + ? > ?)'

/**
 * Claims the key for a new object, for a workspace of the org in an org that
 * is not deleted, until the end of its Restore. Gives false when the key has
 * a row already, or when the workspace cannot take a picture.
 */
export async function claimChatPicture(
  db: D1Database,
  claim: ChatPictureClaim,
): Promise<boolean> {
  const result = await db
    .prepare(
      `INSERT INTO chat_pictures (object_key, org_id, workspace_id, kind,
       message_id, source, media_type, size_bytes, created_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
       WHERE EXISTS (SELECT 1 FROM workspaces w JOIN orgs o ON o.id = w.org_id
         WHERE w.id = ? AND w.org_id = ? AND o.deleted_at IS NULL AND ${NOT_REMOVED})
       ON CONFLICT DO NOTHING`,
    )
    .bind(
      claim.objectKey,
      claim.orgId,
      claim.workspaceId,
      ...keyColumns(claim.key),
      claim.mediaType,
      claim.sizeBytes,
      claim.createdAt,
      claim.workspaceId,
      claim.orgId,
      WORKSPACE_RESTORE_MS,
      claim.createdAt,
    )
    .run()
  return result.meta.changes === 1
}

/** Whether the key has a row, stored or with a write that runs. */
export async function hasChatPicture(
  db: D1Database,
  workspaceId: string,
  key: ChatPictureKey,
): Promise<boolean> {
  const row = await db
    .prepare(
      `SELECT 1 AS found FROM chat_pictures
       WHERE workspace_id = ? AND kind = ? AND message_id = ? AND source = ?`,
    )
    .bind(workspaceId, ...keyColumns(key))
    .first()
  return row !== null
}

/** Marks the object as stored. Gives false when its row is gone. */
export async function finishChatPicture(
  db: D1Database,
  objectKey: string,
  now: number,
): Promise<boolean> {
  const result = await db
    .prepare(
      'UPDATE chat_pictures SET stored_at = ? WHERE object_key = ? AND stored_at IS NULL',
    )
    .bind(now, objectKey)
    .run()
  return result.meta.changes === 1
}

/** The stored picture of a key, until the end of Restore of its workspace. */
export function findChatPicture(
  db: D1Database,
  orgId: string,
  workspaceId: string,
  key: ChatPictureKey,
  now: number,
) {
  return db
    .prepare(
      `SELECT p.object_key AS objectKey, p.media_type AS mediaType
       FROM chat_pictures p JOIN workspaces w ON w.id = p.workspace_id AND w.org_id = p.org_id
       WHERE p.workspace_id = ? AND p.org_id = ? AND p.kind = ? AND p.message_id = ?
       AND p.source = ? AND p.stored_at IS NOT NULL AND ${NOT_REMOVED}`,
    )
    .bind(workspaceId, orgId, ...keyColumns(key), WORKSPACE_RESTORE_MS, now)
    .first<{ objectKey: string; mediaType: string }>()
}

/** The next object keys of an org or a workspace. */
export async function chatPictureKeys(
  db: D1Database,
  scope: ChatPictureScope,
): Promise<string[]> {
  const [column, value] =
    'orgId' in scope
      ? ['org_id', scope.orgId]
      : ['workspace_id', scope.workspaceId]
  const rows = await db
    .prepare(
      `SELECT object_key AS objectKey FROM chat_pictures WHERE ${column} = ?
       ORDER BY object_key LIMIT ${BATCH}`,
    )
    .bind(value)
    .all<{ objectKey: string }>()
  return rows.results.map((row) => row.objectKey)
}

/**
 * The next object keys that the sweep deletes: the rows of a workspace that
 * is gone or whose Restore has ended, and each write that did not finish
 * before `unfinishedBefore`.
 */
export async function sweptChatPictureKeys(
  db: D1Database,
  now: number,
  unfinishedBefore: number,
): Promise<string[]> {
  const rows = await db
    .prepare(
      `SELECT p.object_key AS objectKey FROM chat_pictures p
       LEFT JOIN workspaces w ON w.id = p.workspace_id AND w.org_id = p.org_id
       WHERE w.id IS NULL OR (w.archived_at IS NOT NULL AND w.archived_at + ? <= ?)
       OR (p.stored_at IS NULL AND p.created_at < ?)
       ORDER BY p.object_key LIMIT ${BATCH}`,
    )
    .bind(WORKSPACE_RESTORE_MS, now, unfinishedBefore)
    .all<{ objectKey: string }>()
  return rows.results.map((row) => row.objectKey)
}

/** The keys of `objectKeys` that have a row. */
export async function knownChatPictureKeys(
  db: D1Database,
  objectKeys: readonly string[],
): Promise<Set<string>> {
  const rows = await db
    .prepare(
      `SELECT object_key AS objectKey FROM chat_pictures
       WHERE object_key IN (SELECT value FROM json_each(?))`,
    )
    .bind(JSON.stringify(objectKeys))
    .all<{ objectKey: string }>()
  return new Set(rows.results.map((row) => row.objectKey))
}

export async function deleteChatPictureRows(
  db: D1Database,
  objectKeys: readonly string[],
): Promise<void> {
  await db
    .prepare(
      'DELETE FROM chat_pictures WHERE object_key IN (SELECT value FROM json_each(?))',
    )
    .bind(JSON.stringify(objectKeys))
    .run()
}
