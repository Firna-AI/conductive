import type { AgentChoice } from '../../src/shared/generated/AgentChoice'

import { choice, record } from '../chat/inputs'
import { warnWorker } from '../warnings'

/**
 * The saved merge queue model of a person, or null without one. The save
 * writes the four `merge_queue_*` columns of `user_preferences` together.
 */
export async function accountMergeQueueChoice(
  db: D1Database,
  userId: string,
): Promise<AgentChoice | null> {
  const row = await db
    .prepare(
      `SELECT merge_queue_agent AS agent, merge_queue_model AS model,
       merge_queue_effort AS effort, merge_queue_fast AS fast
       FROM user_preferences WHERE user_id = ? AND merge_queue_agent IS NOT NULL`,
    )
    .bind(userId)
    .first<unknown>()
  if (row === null) return null
  // A stored choice that cannot be read counts as none, so the account
  // still reads, and a restack takes the default model.
  try {
    const fields = record(row)
    return choice({ ...fields, fast: fields.fast === 1 })
  } catch {
    warnWorker({ kind: 'saved_merge_queue_model_unreadable' })
    return null
  }
}

/**
 * Saves the merge queue model of a person, or clears it with null. It
 * writes no other preference, so a person without a saved default keeps
 * none.
 */
export async function saveAccountMergeQueueChoice(
  db: D1Database,
  userId: string,
  selected: AgentChoice | null,
  now: number,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO user_preferences (user_id, merge_queue_agent, merge_queue_model,
       merge_queue_effort, merge_queue_fast, updated_at)
       VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET
       merge_queue_agent = excluded.merge_queue_agent,
       merge_queue_model = excluded.merge_queue_model,
       merge_queue_effort = excluded.merge_queue_effort,
       merge_queue_fast = excluded.merge_queue_fast,
       updated_at = excluded.updated_at`,
    )
    .bind(
      userId,
      selected?.agent ?? null,
      selected?.model ?? null,
      selected?.effort ?? null,
      selected === null ? null : selected.fast ? 1 : 0,
      now,
    )
    .run()
}
