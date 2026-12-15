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
 * The rule of the environments whose secret values the output filters
 * hide, as a query of one `ciphertext` column for the workspace whose ID
 * `workspaceId` gives: the environment of the running start, and those of
 * earlier starts since the last cold boot, because a program that kept
 * running can still print their values. Each reader takes them in the
 * statement that needs them, so that a start that records its environment
 * between two reads cannot hide a value from the caller.
 */
function outputEnvironmentRule(workspaceId: '?1' | 'w.id'): string {
  return `SELECT environment_ciphertext AS ciphertext FROM workspace_runtime
    WHERE workspace_id = ${workspaceId} AND environment_ciphertext IS NOT NULL
    UNION
    SELECT environment_ciphertext FROM workspace_kept_environments
    WHERE workspace_id = ${workspaceId}`
}

/** The environments of the output rule for one workspace. */
export async function outputEnvironments(
  db: D1Database,
  workspaceId: string,
): Promise<string[]> {
  const rows = await db
    .prepare(outputEnvironmentRule('?1'))
    .bind(workspaceId)
    .all<{ ciphertext: string }>()
  return rows.results.map((row) => row.ciphertext)
}

/**
 * The `outputEnvironments` column of a workspace query, in the same
 * statement as the workspace: the environments of the output rule, as a
 * JSON array.
 */
export function outputEnvironmentsColumn(table: 'w'): string {
  return `(SELECT json_group_array(ciphertext)
    FROM (${outputEnvironmentRule(`${table}.id`)})) AS outputEnvironments`
}

/** The environments of the `outputEnvironments` column. */
export function outputEnvironmentsField(column: string): string[] {
  const value: unknown = JSON.parse(column)
  if (!Array.isArray(value)) throw invalidOutputEnvironments()
  return value.map((ciphertext: unknown) => {
    if (typeof ciphertext !== 'string') throw invalidOutputEnvironments()
    return ciphertext
  })
}

function invalidOutputEnvironments(): Error {
  return new Error('The output environments of a workspace are not a list.')
}
