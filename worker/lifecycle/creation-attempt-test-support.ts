/**
 * Writes a creation attempt for a test. Production writes it with the
 * creation claim.
 */
export async function registerCreationAttempt(
  db: D1Database,
  input: {
    id: string
    orgId: string
    senderUserId: string
    messageId: string
    now: number
  },
): Promise<void> {
  await db
    .prepare(
      'INSERT OR IGNORE INTO workspace_creation_attempts (workspace_id, org_id, sender_user_id, first_message_id, created_at) VALUES (?, ?, ?, ?, ?)',
    )
    .bind(input.id, input.orgId, input.senderUserId, input.messageId, input.now)
    .run()
}
