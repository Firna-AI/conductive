import { decrypt, encrypt } from '../../security/crypto'
import { ProviderError } from '../errors'
import { secretToken } from '../machine/identity'
import type { InstaboxContext } from './context'
import { invalidResponse } from './errors'

/** The encryption context binds the account, the machine, and the port. */
function tokenContext(account: string, machine: string, port: number): string {
  return JSON.stringify(['instabox-port-token', account, machine, port])
}

/**
 * Keeps the token of a private port encrypted in D1, because Instabox gives
 * it only when it publishes the port or gives it a new token.
 */
export async function savePortToken(
  context: InstaboxContext,
  machine: string,
  port: number,
  token: string,
): Promise<void> {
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
  await context.db
    .prepare(
      `INSERT INTO instabox_port_tokens (provider_account, sandbox_id, port, ciphertext)
       VALUES (?, ?, ?, ?) ON CONFLICT (provider_account, sandbox_id, port)
       DO UPDATE SET ciphertext = excluded.ciphertext`,
    )
    .bind(context.accountId, machine, port, ciphertext)
    .run()
}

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
    .first<string>('ciphertext')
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
