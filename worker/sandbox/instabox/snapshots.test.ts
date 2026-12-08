import { expect, it } from 'vitest'

import { runningMachine } from './contract-capabilities.test-support'
import { instaboxFixture, sent } from './client.test-support'

const fixture = instaboxFixture()

const saveKey =
  'snapshot-17dd3ad9a15cd37f7fd36f2e4ff3c1cff1c7c39d7c1f0aea0a8d206fb41126df'

it('stops a running machine cold before it saves its snapshot', async () => {
  const { server, client } = await fixture()
  runningMachine(server)

  await expect(
    client.saveSnapshot('sandbox-one', 'org-image'),
  ).resolves.toEqual({
    name: 'org-image',
    sourceSandboxId: 'sandbox-one',
    status: 'ready',
  })

  const changes = server.requests
    .filter((request) => request.method === 'POST')
    .map((request) => new URL(request.url).pathname)
  expect(changes).toEqual([
    '/v1/machines/sandbox-one/stop',
    '/v1/machines/sandbox-one/snapshots',
  ])
  const [save] = sent(server, 'POST', '/v1/machines/sandbox-one/snapshots')
  expect(save.body).toEqual({ name: 'conductive-org-image' })
  expect(save.request.headers.get('Idempotency-Key')).toBe(saveKey)
})

it('recovers a lost save reply with a save of the same key', async () => {
  let lose = true
  const { server, client } = await fixture({
    fetch: (server) => async (request) => {
      const response = await server.fetch(request)
      if (lose && new URL(request.url).pathname.endsWith('/snapshots')) {
        lose = false
        throw new Error(`lost ${server.apiKey}`)
      }
      return response
    },
  })
  runningMachine(server)

  await expect(
    client.saveSnapshot('sandbox-one', 'org-image'),
  ).rejects.toMatchObject({ kind: 'unavailable', status: 503 })
  await expect(client.getSnapshot('org-image')).rejects.toMatchObject({
    kind: 'not_found',
    status: 404,
  })
  await expect(
    client.saveSnapshot('sandbox-one', 'org-image'),
  ).resolves.toEqual({
    name: 'org-image',
    sourceSandboxId: 'sandbox-one',
    status: 'ready',
  })
  await expect(client.getSnapshot('org-image')).resolves.toMatchObject({
    status: 'ready',
  })

  expect(server.snapshots.size).toBe(1)
  expect(
    sent(server, 'POST', '/v1/machines/sandbox-one/snapshots').map(
      ({ request }) => request.headers.get('Idempotency-Key'),
    ),
  ).toEqual([saveKey, saveKey])
})

it('deletes the snapshot with the confirm header and keeps the name deleted', async () => {
  const { server, client } = await fixture()
  runningMachine(server)
  await client.saveSnapshot('sandbox-one', 'org-image')

  await client.deleteSnapshot('org-image')

  const [deletion] = sent(server, 'DELETE', '/v1/snapshots/sn_1')
  expect(deletion.request.headers.get('X-Confirm-Delete')).toBe('sn_1')
  expect(server.snapshots.size).toBe(0)
  await expect(
    client.saveSnapshot('sandbox-one', 'org-image'),
  ).rejects.toMatchObject({ kind: 'not_found', status: 404 })
  expect(
    sent(server, 'POST', '/v1/machines/sandbox-one/snapshots'),
  ).toHaveLength(1)
})
