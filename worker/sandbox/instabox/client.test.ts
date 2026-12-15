import { expect, it } from 'vitest'

import { ProviderAccountError } from '../accounts'
import { providerForAccount } from '../client'
import { runningMachine } from './contract-capabilities.test-support'
import { instaboxFixture } from './client.test-support'

const fixture = instaboxFixture()

const accounts = JSON.stringify({
  instabox: {
    kind: 'instabox',
    apiKey: 'ibk_fake-instabox-key',
    baseSnapshotId: 'sn_base',
  },
})

it('gives the Instabox account a client that sends its key only to the fixed origin', async () => {
  const { server, harness } = await fixture()
  runningMachine(server)
  const env = { ...harness.env, SANDBOX_PROVIDER_ACCOUNTS: accounts }

  await expect(
    providerForAccount(env, server.fetch, 'instabox').get('sandbox-one'),
  ).resolves.toEqual({ id: 'sandbox-one', state: 'ready' })
  expect(() =>
    providerForAccount(
      { ...env, BOAT_KEY_ENCRYPTION_KEY: '' },
      server.fetch,
      'instabox',
    ),
  ).toThrowError(ProviderAccountError)

  expect(
    server.requests.map((request) => [
      request.url,
      request.headers.get('X-API-Key'),
    ]),
  ).toEqual([
    ['https://api.instabox.sh/v1/machines/sandbox-one', server.apiKey],
  ])
})

it('rejects desktop and fork with the safe unsupported error', async () => {
  const { server, client } = await fixture()
  for (const call of [
    () => client.desktop('sandbox-one'),
    () =>
      client.fork('sandbox-one', { ttlSeconds: 60, idempotencyKey: 'fork' }),
  ])
    await expect(call()).rejects.toMatchObject({
      kind: 'unavailable',
      status: 501,
      providerCode: 'unsupported_operation',
    })
  expect(server.requests).toHaveLength(0)
})
