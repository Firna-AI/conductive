import { afterAll, beforeAll } from 'vitest'

import type { HttpFetch } from '../../env'
import { createHarness, type TestHarness } from '../../test-support/harness'
import { FakeInstabox } from '../../test-support/fake-instabox'
import type { ProviderAllocationMode } from '../provider'
import { InstaboxClient } from './client'

/** A fixed account ID, so the derived machine name is a known literal. */
export const accountId = 'instabox'

export function instaboxFixture() {
  let harness: TestHarness
  beforeAll(async () => {
    harness = await createHarness()
  })
  afterAll(async () => {
    await harness.dispose()
  })
  /** Each call starts with no Instabox records, so tests keep their own data. */
  return async (
    options: {
      allocationMode?: ProviderAllocationMode
      fetch?: (server: FakeInstabox, harness: TestHarness) => HttpFetch
    } = {},
  ) => {
    await harness.env.DB.batch([
      harness.env.DB.prepare('DELETE FROM instabox_port_tokens'),
      harness.env.DB.prepare('DELETE FROM instabox_snapshots'),
    ])
    const server = new FakeInstabox()
    const client = (
      allocationMode = options.allocationMode,
      account = accountId,
    ) =>
      new InstaboxClient({
        accountId: account,
        apiKey: server.apiKey,
        baseSnapshotId: 'sn_base',
        db: harness.env.DB,
        encryptionKey: harness.env.BOAT_KEY_ENCRYPTION_KEY,
        fetch: options.fetch ? options.fetch(server, harness) : server.fetch,
        allocationMode,
      })
    return {
      server,
      client: client(),
      cleanup: client('cleanup'),
      /** A client of another account, with the same server and storage. */
      accountClient: (account: string) => client(undefined, account),
      harness,
    }
  }
}

export const createInput = {
  name: 'Workspace',
  ttlSeconds: 1800,
  idempotencyKey: 'request-one',
  env: { WORKSPACE_TOKEN: 'workspace-secret' },
  labels: { org: 'org-one' },
}

/** The requests of one method and path, with the JSON body of each. */
export function sent(server: FakeInstabox, method: string, path: string) {
  return server.requests.flatMap((request, index) =>
    request.method === method && new URL(request.url).pathname === path
      ? [{ request, body: server.bodies[index] }]
      : [],
  )
}

/** The argument lists of the streamed helper commands, in order. */
export function helperCommands(server: FakeInstabox) {
  return sent(server, 'POST', '/v1/machines/sandbox-one/exec').flatMap(
    ({ body }) =>
      typeof body === 'object' &&
      body !== null &&
      'argv' in body &&
      Array.isArray(body.argv)
        ? [{ argv: body.argv.map(String), body }]
        : [],
  )
}
