import { afterEach, expect, it, vi } from 'vitest'

import type { HttpFetch } from '../../env'
import type { FakeInstabox } from '../../test-support/fake-instabox'
import { ProviderError } from '../errors'
import type { PrivatePort } from '../provider'
import { runningMachine } from './contract-capabilities.test-support'
import { instaboxFixture, sent } from './client.test-support'
import { INSTABOX_PORT_COOKIE } from './ports'

const fixture = instaboxFixture()

afterEach(() => {
  vi.useRealTimers()
})

/**
 * Holds the reply of the first publish after the fake made its token, as a
 * slow reply does. `published` settles when that publish reached the fake.
 */
function slowFirstPublish() {
  let release = () => {}
  let reached = () => {}
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  const published = new Promise<void>((resolve) => {
    reached = resolve
  })
  let publishes = 0
  const fetch =
    (server: FakeInstabox): HttpFetch =>
    async (request) => {
      const response = await server.fetch(request)
      if (
        new URL(request.url).pathname.endsWith('/ports') &&
        ++publishes === 1
      ) {
        reached()
        await held
      }
      return response
    }
  return { fetch, published, release }
}

/** The cookie of the token that Instabox accepts now. */
function liveCookie(server: FakeInstabox): string {
  return `${INSTABOX_PORT_COOKIE}=${server.portToken()}`
}

function cookie(port: PrivatePort): string | undefined {
  return port.credential.headers.Cookie
}

function publishes(server: FakeInstabox) {
  return sent(server, 'POST', '/v1/machines/sandbox-one/ports').map(
    ({ body }) => body,
  )
}

it('stores the live token when two first calls for one port cross', async () => {
  const slow = slowFirstPublish()
  const { server, client } = await fixture({ fetch: slow.fetch })
  runningMachine(server)

  const first = client.privatePort('sandbox-one', 7681, 'network')
  await slow.published
  const [second] = await Promise.allSettled([
    client.privatePort('sandbox-one', 7681, 'network'),
  ])
  slow.release()
  await first
  const later = await client.privatePort('sandbox-one', 7681, 'network')

  expect(cookie(later)).toBe(liveCookie(server))
  expect(second).toMatchObject({
    status: 'rejected',
    reason: { kind: 'unavailable', status: 503 },
  })
  expect(publishes(server)).toEqual([{ port: 7681, access: 'private' }])
})

it('keeps the token of a newer claim when the claim of a slow call ran out', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  const slow = slowFirstPublish()
  const { server, client } = await fixture({ fetch: slow.fetch })
  runningMachine(server)

  const first = client.privatePort('sandbox-one', 7681, 'network')
  await slow.published
  vi.setSystemTime(Date.now() + 60 * 60_000)
  const second = await client.privatePort('sandbox-one', 7681, 'network')
  slow.release()
  const late = await first
  const later = await client.privatePort('sandbox-one', 7681, 'network')

  expect([late, second, later].map(cookie)).toEqual([
    liveCookie(server),
    liveCookie(server),
    liveCookie(server),
  ])
  expect(publishes(server)).toEqual([
    { port: 7681, access: 'private' },
    { port: 7681, access: 'private' },
    { port: 7681, access: 'private', rotateToken: true },
  ])
})

it('refuses a token row that moved to another port, machine, or account', async () => {
  const { server, client, accountClient, harness } = await fixture()
  runningMachine(server)
  runningMachine(server, 'sandbox-two')
  await client.privatePort('sandbox-one', 7681, 'network')
  const moves = {
    port: { account: 'instabox', machine: 'sandbox-one', port: 7682 },
    machine: { account: 'instabox', machine: 'sandbox-two', port: 7681 },
    account: { account: 'instabox-two', machine: 'sandbox-one', port: 7681 },
  }

  const outcomes: Record<string, unknown> = {}
  for (const [name, target] of Object.entries(moves)) {
    await harness.env.DB.prepare(
      `INSERT INTO instabox_port_tokens (provider_account, sandbox_id, port,
         ciphertext, publish_claim, publish_claim_until)
       SELECT ?, ?, ?, ciphertext, publish_claim, publish_claim_until
       FROM instabox_port_tokens
       WHERE provider_account = 'instabox' AND sandbox_id = 'sandbox-one' AND port = 7681`,
    )
      .bind(target.account, target.machine, target.port)
      .run()
    outcomes[name] = await accountClient(target.account)
      .privatePort(target.machine, target.port, 'network')
      .then(
        () => 'a token',
        (error: unknown) =>
          error instanceof ProviderError
            ? { kind: error.kind, status: error.status, message: error.message }
            : 'another error',
      )
  }

  const refused = {
    kind: 'invalid_response',
    status: 502,
    message: 'The sandbox provider request failed: invalid_response',
  }
  expect(outcomes).toEqual({
    port: refused,
    machine: refused,
    account: refused,
  })
})
