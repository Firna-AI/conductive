/**
 * The D1 mark of a sandbox that can hold the memory of its last stop, as
 * [Memory stops](memory-stops.md) says. A row means that the next resume
 * keeps that memory, while the workspace token from before `kept_at` is
 * still the live token. So each revocation of the token, such as Archive or
 * a suspension, makes the next resume boot cold with no write here.
 */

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
    .prepare(
      `SELECT 1 AS kept FROM workspace_memory m
       JOIN workspace_tokens t ON t.workspace_id = m.workspace_id
       WHERE m.workspace_id = ? AND t.revoked_at IS NULL
         AND t.created_at <= m.kept_at`,
    )
    .bind(workspaceId)
    .first<{ kept: number }>()
  return row !== null
}
