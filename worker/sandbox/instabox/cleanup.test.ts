import { expect, it } from 'vitest'

import { ProviderAllocationAbsent } from '../errors'
import {
  createInput,
  helperCommands,
  instaboxFixture,
  sent,
} from './client.test-support'

const fixture = instaboxFixture()

it('finds the machine of a create by its unique name, with no create or guest setup', async () => {
  const { server, client, cleanup } = await fixture()
  await client.create(createInput)
  const creates = sent(server, 'POST', '/v1/machines').length
  const helpers = helperCommands(server).length

  await expect(cleanup.create(createInput)).resolves.toEqual({
    id: 'sandbox-one',
    state: 'provisioned',
  })

  expect(sent(server, 'POST', '/v1/machines')).toHaveLength(creates)
  expect(helperCommands(server)).toHaveLength(helpers)
})

it('proves absence when the replay of a failed create finds no machine', async () => {
  const { server, client, cleanup } = await fixture()
  server.operationState = 'failed'
  await expect(client.create(createInput)).rejects.toMatchObject({
    providerCode: 'no_capacity',
  })
  server.machines.clear()

  await expect(cleanup.create(createInput)).rejects.toBeInstanceOf(
    ProviderAllocationAbsent,
  )

  const creates = sent(server, 'POST', '/v1/machines')
  expect(
    creates.map(({ request }) => request.headers.get('Idempotency-Key')),
  ).toEqual(['request-one', 'request-one'])
  expect(server.machines.size).toBe(0)
})

it('proves absence for an image that never became ready, without a request to create', async () => {
  const { server, cleanup } = await fixture()

  await expect(
    cleanup.create({ ...createInput, snapshotName: 'image-never-saved' }),
  ).rejects.toBeInstanceOf(ProviderAllocationAbsent)

  expect(sent(server, 'POST', '/v1/machines')).toHaveLength(0)
})
