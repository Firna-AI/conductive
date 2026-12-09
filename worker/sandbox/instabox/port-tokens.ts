import { decrypt, encrypt } from '../../security/crypto'
import { ProviderError } from '../errors'
import { secretToken } from '../machine/identity'
import type { InstaboxContext } from './context'
import { REQUEST_TIMEOUT_MS } from './control'
import { invalidResponse } from './errors'

/**
 * The lease of a publish claim. It outlasts the two publish requests of the
 * claimant, so no request of an earlier claimant can still give the port a
 * new token when another caller takes the claim over.
 */
const CLAIM_MS = 3 * REQUEST_TIMEOUT_MS

/** The encryption context binds the account, the machine, and the port. */
function tokenContext(account: string, machine: string, port: number): string {
  return JSON.stringify(['instabox-port-token', account, machine, port])
}

/**
 * Claims the publish of a port that has no stored token, because Instabox
 * shows a token once and a new token ends the old one. Only the claimant
 * publishes the port and saves its token. Gives the claim, or null while a
 * token is stored or the lease of another claim lasts.
 */
export async function claimPortToken(
  context: InstaboxContext,
  machine: string,
  port: number,
): Promise<string | null> {
  const claim = crypto.randomUUID()
  const now = Date.now()
  const result = await context.db
    .prepare(
      `INSERT INTO instabox_port_tokens
         (provider_account, sandbox_id, port, publish_claim, publish_claim_until)
       VALUES (?, ?, ?, ?, ?) ON CONFLICT (provider_account, sandbox_id, port)
       DO UPDATE SET publish_claim = excluded.publish_claim,
         publish_claim_until = excluded.publish_claim_until
       WHERE instabox_port_tokens.ciphertext IS NULL
         AND COALESCE(instabox_port_tokens.publish_claim_until, 0) <= ?`,
    )
    .bind(context.accountId, machine, port, claim, now + CLAIM_MS, now)
    .run()
  return result.meta.changes === 1 ? claim : null
}

/**
 * Keeps the token of a claimed port encrypted in D1, and ends the claim.
 * Saves nothing and gives false when the claim is no longer the caller's or
 * its lease ran out, because a later claimant can have replaced the token.
 */
export async function savePortToken(
  context: InstaboxContext,
  machine: string,
  port: number,
  claim: string,
  token: string,
): Promise<boolean> {
  let ciphertext: string
  try {
    ciphertext = await encrypt(
      secretToken(token),
      tokenContext(context.accountId, machine, port),
      context.encryptionKey,
    )
  } catch {
    throw new ProviderError('unavailable', 503)
  }
  const result = await context.db
    .prepare(
      `UPDATE instabox_port_tokens SET ciphertext = ?, publish_claim = NULL,
         publish_claim_until = NULL
       WHERE provider_account = ? AND sandbox_id = ? AND port = ?
         AND publish_claim = ? AND publish_claim_until > ?`,
    )
    .bind(ciphertext, context.accountId, machine, port, claim, Date.now())
    .run()
  return result.meta.changes === 1
}

/** The stored token of a port, or null before its claimant saves one. */
export async function portToken(
  context: InstaboxContext,
  machine: string,
  port: number,
): Promise<string | null> {
  const ciphertext = await context.db
    .prepare(
      'SELECT ciphertext FROM instabox_port_tokens WHERE provider_account = ? AND sandbox_id = ? AND port = ?',
    )
    .bind(context.accountId, machine, port)
    .first<string | null>('ciphertext')
  if (!ciphertext) return null
  try {
    return secretToken(
      await decrypt(
        ciphertext,
        tokenContext(context.accountId, machine, port),
        context.encryptionKey,
      ),
    )
  } catch {
    return invalidResponse()
  }
}

export async function deletePortTokens(
  context: InstaboxContext,
  machine: string,
): Promise<void> {
  await context.db
    .prepare(
      'DELETE FROM instabox_port_tokens WHERE provider_account = ? AND sandbox_id = ?',
    )
    .bind(context.accountId, machine)
    .run()
}
