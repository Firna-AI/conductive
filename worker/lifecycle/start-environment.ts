import type { StopMode } from '../sandbox/provider'

/**
 * Records the environment of a start before the sandbox gets it. A `memory`
 * start keeps the environment of each earlier start since the last cold
 * boot, because programs that kept running can still print its values. A
 * `cold` start drops them.
 */
export async function recordRunningEnvironment(
  db: D1Database,
  workspaceId: string,
  ciphertext: string | null,
  mode: StopMode,
): Promise<void> {
  const earlier =
    mode === 'memory'
      ? db
          .prepare(
            `INSERT OR IGNORE INTO workspace_kept_environments
               (workspace_id, environment_ciphertext)
             SELECT workspace_id, environment_ciphertext FROM workspace_runtime
             WHERE workspace_id = ? AND environment_ciphertext IS NOT NULL`,
          )
          .bind(workspaceId)
      : db
          .prepare(
            'DELETE FROM workspace_kept_environments WHERE workspace_id = ?',
          )
          .bind(workspaceId)
  await db.batch([
    earlier,
    db
      .prepare(
        'UPDATE workspace_runtime SET environment_ciphertext = ? WHERE workspace_id = ?',
      )
      .bind(ciphertext, workspaceId),
  ])
}

export async function runningEnvironment(
  db: D1Database,
  workspaceId: string,
): Promise<string | null> {
  const row = await db
    .prepare(
      'SELECT environment_ciphertext AS ciphertext FROM workspace_runtime WHERE workspace_id = ?',
    )
    .bind(workspaceId)
    .first<{ ciphertext: string | null }>()
  return row?.ciphertext ?? null
}

/**
 * The environment of the running start and those of earlier starts since
 * the last cold boot, in one statement, so that a start that records its
 * environment between two reads cannot hide a value from the caller.
 */
export async function outputEnvironments(
  db: D1Database,
  workspaceId: string,
): Promise<string[]> {
  const rows = await db
    .prepare(
      `SELECT environment_ciphertext AS ciphertext FROM workspace_runtime
       WHERE workspace_id = ? AND environment_ciphertext IS NOT NULL
       UNION
       SELECT environment_ciphertext FROM workspace_kept_environments
       WHERE workspace_id = ?`,
    )
    .bind(workspaceId, workspaceId)
    .all<{ ciphertext: string }>()
  return rows.results.map((row) => row.ciphertext)
}
