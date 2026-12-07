export function workspaceExists(
  db: D1Database,
  orgId: string,
  workspaceId: string,
): Promise<{ id: string } | null> {
  return db
    .prepare('SELECT id FROM workspaces WHERE org_id = ? AND id = ?')
    .bind(orgId, workspaceId)
    .first<{ id: string }>()
}

export async function completeCreationAttempt(
  db: D1Database,
  workspaceId: string,
): Promise<void> {
  await db
    .prepare(
      "UPDATE workspace_creation_attempts SET state = 'succeeded' WHERE workspace_id = ? AND state = 'pending'",
    )
    .bind(workspaceId)
    .run()
}

export async function markCreationFailed(
  db: D1Database,
  workspaceId: string,
  error?: { code: string; message: string },
): Promise<void> {
  await db
    .prepare(
      "UPDATE workspace_creation_attempts SET state = 'failed', error_code = COALESCE(error_code, ?), error_message = COALESCE(error_message, ?) WHERE workspace_id = ?",
    )
    .bind(error?.code ?? null, error?.message ?? null, workspaceId)
    .run()
}

export function parentCreationState(
  db: D1Database,
  orgId: string,
  workspaceId: string,
): Promise<{ state: 'pending' | 'succeeded' | 'failed' | null } | null> {
  return db
    .prepare(
      `SELECT a.state FROM workspaces w
       LEFT JOIN workspace_creation_attempts a ON a.workspace_id = w.id AND a.org_id = w.org_id
       WHERE w.id = ? AND w.org_id = ?`,
    )
    .bind(workspaceId, orgId)
    .first()
}
