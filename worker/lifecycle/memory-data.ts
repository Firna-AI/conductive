import type { Workspace } from '../../src/shared/generated/Workspace'

/**
 * The D1 mark of a sandbox that can hold the memory of its last stop, as
 * [Memory stops](memory-stops.md) says. A row means that the next resume
 * keeps that memory, while the workspace token from before `kept_at` is
 * still the live token. So each revocation of the token, such as Archive or
 * a suspension, makes the next resume boot cold with no write here.
 */

/**
 * The rule of the mark, as an SQL expression for the workspace whose ID
 * `workspaceId` gives: 1 when the next resume keeps the memory of the last
 * stop, else 0. The resume and each read share it, so a read never says
 * that programs were kept when the next resume boots cold.
 */
function keptMemory(workspaceId: '?' | 'w.id'): string {
  return `EXISTS (SELECT 1 FROM workspace_memory kept_memory
    JOIN workspace_tokens kept_token ON kept_token.workspace_id = kept_memory.workspace_id
    WHERE kept_memory.workspace_id = ${workspaceId} AND kept_token.revoked_at IS NULL
      AND kept_token.created_at <= kept_memory.kept_at)`
}

/** From now on, a stop that the app does not make cold keeps the memory. */
export async function markSandboxMemory(
  db: D1Database,
  workspaceId: string,
  now: number,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO workspace_memory (workspace_id, kept_at) VALUES (?, ?)
       ON CONFLICT(workspace_id) DO UPDATE SET kept_at = excluded.kept_at`,
    )
    .bind(workspaceId, now)
    .run()
}

/** The next resume boots cold, whatever the sandbox still holds. */
export async function clearSandboxMemory(
  db: D1Database,
  workspaceId: string,
): Promise<void> {
  await db
    .prepare('DELETE FROM workspace_memory WHERE workspace_id = ?')
    .bind(workspaceId)
    .run()
}

/**
 * An org deletion stops each sandbox cold, so each resume after a Restore
 * of the org boots cold too (design call 31). The statement runs in the
 * batch of the deletion, and it applies only once the org is deleted.
 */
export function deletedOrgMemoryStatement(
  db: D1Database,
  orgId: string,
): D1PreparedStatement {
  return db
    .prepare(
      `DELETE FROM workspace_memory WHERE workspace_id IN
       (SELECT id FROM workspaces WHERE org_id = ?)
       AND EXISTS (SELECT 1 FROM orgs WHERE id = ? AND deleted_at IS NOT NULL)`,
    )
    .bind(orgId, orgId)
}

/** Whether the next resume keeps the memory of the last stop. */
export async function keepsSandboxMemory(
  db: D1Database,
  workspaceId: string,
): Promise<boolean> {
  const row = await db
    .prepare(`SELECT ${keptMemory('?')} AS kept`)
    .bind(workspaceId)
    .first<{ kept: number }>()
  return row?.kept === 1
}

/**
 * The `programsKept` column of a workspace query, in the same statement as
 * the workspace: for a stopped workspace, whether its last stop kept the
 * running programs, as the next resume does. It is null in each other
 * state.
 */
export function programsKeptColumn(table: 'w'): string {
  return `CASE WHEN ${table}.state = 'stopped'
    THEN ${keptMemory(`${table}.id`)} END AS programsKept`
}

/**
 * The `programsKept` field of a workspace record, from the `programsKept`
 * column. A workspace that is not stopped has none.
 */
export function programsKeptFields(row: {
  programsKept: number | null
}): Pick<Workspace, 'programsKept'> {
  return row.programsKept === null
    ? {}
    : { programsKept: row.programsKept === 1 }
}
