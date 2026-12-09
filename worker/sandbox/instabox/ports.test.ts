import { expect, it } from 'vitest'

import { PREVIEW_INGRESS_PATH } from '../../../src/shared/preview-ingress'
import { runningMachine } from './contract-capabilities.test-support'
import { instaboxFixture, sent } from './client.test-support'

const fixture = instaboxFixture()

/** The stored tokens. A claim without a saved token is not one. */
function tokenRows(harness: Awaited<ReturnType<typeof fixture>>['harness']) {
  return harness.env.DB.prepare(
    "SELECT port, ciphertext FROM instabox_port_tokens WHERE provider_account = 'instabox' AND ciphertext IS NOT NULL",
  ).all<{ port: number; ciphertext: string }>()
}

it('keeps the token of a private port encrypted and reuses it without a new publish', async () => {
  const { server, client, harness } = await fixture()
  runningMachine(server)

  const first = await client.privatePort('sandbox-one', 7681, 'network')
  const second = await client.privatePort('sandbox-one', 7681, 'network')

  expect(first).toEqual({
    origin: 'https://7681-sandbox-one.instabox.tech',
    credential: {
      headers: { Cookie: '__Host-instabox_port_auth=ibp_fake-port-token-1' },
      stripCookies: ['__Host-instabox_port_auth'],
      stripHeaders: [],
      stripQueryParameters: ['_token'],
    },
  })
  expect(second).toEqual(first)
  expect(
    sent(server, 'POST', '/v1/machines/sandbox-one/ports').map(
      ({ body }) => body,
    ),
  ).toEqual([{ port: 7681, access: 'private' }])
  const { results } = await tokenRows(harness)
  expect(results.map((row) => row.port)).toEqual([7681])
  expect(results[0].ciphertext).not.toContain('ibp_fake-port-token-1')
})

it('asks for a new token when the stored token is missing', async () => {
  const { server, client, harness } = await fixture()
  runningMachine(server)
  await client.privatePort('sandbox-one', 7681, 'network')
  await harness.env.DB.prepare('DELETE FROM instabox_port_tokens').run()

  await expect(
    client.privatePort('sandbox-one', 7681, 'network'),
  ).resolves.toMatchObject({
    credential: {
      headers: { Cookie: '__Host-instabox_port_auth=ibp_fake-port-token-2' },
    },
  })

  expect(
    sent(server, 'POST', '/v1/machines/sandbox-one/ports').map(
      ({ body }) => body,
    ),
  ).toEqual([
    { port: 7681, access: 'private' },
    { port: 7681, access: 'private' },
    { port: 7681, access: 'private', rotateToken: true },
  ])
})

it('registers the preview relay port as its own alias in localhost mode', async () => {
  const { server, client } = await fixture()
  runningMachine(server)

  await expect(
    client.privatePort('sandbox-one', 7682, 'localhost'),
  ).resolves.toMatchObject({ origin: 'https://7682-sandbox-one.instabox.tech' })

  expect(server.guest.helpers).toEqual([
    {
      kind: 'preview_ingress',
      ingressPath: PREVIEW_INGRESS_PATH,
      ingress: {
        sandboxId: 'sandbox-one',
        domain: 'instabox.tech',
        aliases: { '7682': 7682 },
      },
    },
  ])
})

it('refuses a port reply whose URL is not the fixed port origin', async () => {
  const { server, client, harness } = await fixture({
    fetch: (server) => async (request) => {
      const response = await server.fetch(request)
      if (!new URL(request.url).pathname.endsWith('/ports')) return response
      const value: unknown = await response.json()
      return Response.json({
        ...(typeof value === 'object' ? value : {}),
        url: 'https://7681-sandbox-one.attacker.test',
      })
    },
  })
  runningMachine(server)

  await expect(
    client.privatePort('sandbox-one', 7681, 'network'),
  ).rejects.toMatchObject({ kind: 'invalid_response', status: 502 })
  expect((await tokenRows(harness)).results).toEqual([])
})
