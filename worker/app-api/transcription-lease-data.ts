const TRANSCRIPTION_LEASE_MS = 90_000

export async function claimTranscriptionLease(
  db: D1Database,
  userId: string,
  token: string,
  now: number,
): Promise<boolean> {
  const claimed = await db
    .prepare(
      `INSERT INTO transcription_leases (user_id, token, expires_at)
       VALUES (?1, ?2, ?3)
       ON CONFLICT(user_id) DO UPDATE
       SET token = excluded.token, expires_at = excluded.expires_at
       WHERE transcription_leases.expires_at <= ?4
       RETURNING token`,
    )
    .bind(userId, token, now + TRANSCRIPTION_LEASE_MS, now)
    .first<string>('token')
  return claimed === token
}

export async function releaseTranscriptionLease(
  db: D1Database,
  userId: string,
  token: string,
): Promise<void> {
  await db
    .prepare('DELETE FROM transcription_leases WHERE user_id = ? AND token = ?')
    .bind(userId, token)
    .run()
}
