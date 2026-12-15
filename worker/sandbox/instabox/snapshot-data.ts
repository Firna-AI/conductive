/**
 * The map from the app's snapshot name to the Instabox snapshot ID. A
 * deleted row is a tombstone, so a late save cannot bring the name back.
 */
export interface SnapshotRecord {
  sourceSandboxId: string
  /**
   * The save writes the row before it stops the machine and sends its
   * request. Only a save reply writes the ID. So the row has no ID until a
   * reply arrives, whether or not the request went out.
   */
  snapshotId: string | null
  state: 'pending' | 'ready' | 'deleted'
}

export function readSnapshotRecord(
  db: D1Database,
  account: string,
  name: string,
): Promise<SnapshotRecord | null> {
  return db
    .prepare(
      `SELECT source_sandbox_id AS sourceSandboxId, snapshot_id AS snapshotId, state
       FROM instabox_snapshots WHERE provider_account = ? AND name = ?`,
    )
    .bind(account, name)
    .first<SnapshotRecord>()
}

/** Records a save before its request. An existing row keeps its source. */
export async function claimSnapshot(
  db: D1Database,
  account: string,
  name: string,
  sourceSandboxId: string,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO instabox_snapshots (provider_account, name, source_sandbox_id)
       VALUES (?, ?, ?) ON CONFLICT (provider_account, name) DO NOTHING`,
    )
    .bind(account, name, sourceSandboxId)
    .run()
}

/** Stores the ID of a save and its state, unless the name was deleted. */
export async function recordSnapshot(
  db: D1Database,
  account: string,
  name: string,
  snapshotId: string,
  state: 'pending' | 'ready',
): Promise<boolean> {
  const result = await db
    .prepare(
      `UPDATE instabox_snapshots SET snapshot_id = ?, state = ?
       WHERE provider_account = ? AND name = ? AND state != 'deleted'
       AND (snapshot_id IS NULL OR snapshot_id = ?)`,
    )
    .bind(snapshotId, state, account, name, snapshotId)
    .run()
  return result.meta.changes === 1
}

/** Marks the name deleted, or writes a tombstone for a name without a row. */
export async function retireSnapshot(
  db: D1Database,
  account: string,
  name: string,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO instabox_snapshots (provider_account, name, source_sandbox_id, state)
       VALUES (?, ?, '', 'deleted') ON CONFLICT (provider_account, name)
       DO UPDATE SET state = 'deleted'`,
    )
    .bind(account, name)
    .run()
}
