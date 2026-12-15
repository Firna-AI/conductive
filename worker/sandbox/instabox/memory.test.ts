import { expect, it } from 'vitest'

import { createInput, instaboxFixture, sent } from './client.test-support'

const fixture = instaboxFixture()

it('suspends at a memory stop and brings the programs back at a memory resume', async () => {
  const { server, client } = await fixture()
  await client.create(createInput)

  await expect(client.stop('sandbox-one', 'memory')).resolves.toEqual({
    id: 'sandbox-one',
    state: 'archived',
  })
  expect(server.machines.get('sandbox-one')?.state).toBe('suspended')
  expect(sent(server, 'POST', '/v1/machines/sandbox-one/stop')).toEqual([])

  await expect(
    client.resume('sandbox-one', { WORKSPACE_TOKEN: 'kept' }, 900, 'memory'),
  ).resolves.toEqual({ id: 'sandbox-one', state: 'ready' })

  const [suspend] = sent(server, 'POST', '/v1/machines/sandbox-one/suspend')
  expect(suspend.body).toEqual({})
  expect(suspend.request.headers.get('Idempotency-Key')).toMatch(/\S/)
  expect(sent(server, 'POST', '/v1/machines/sandbox-one/stop')).toEqual([])
  expect(server.machines.get('sandbox-one')?.processesPreserved).toBe(true)
  expect(server.guest.environmentContents.at(-1)).toBe(
    "export 'WORKSPACE_TOKEN=kept'\n",
  )
})

it('discards the saved memory before a cold resume, once the paused state is saved', async () => {
  const { server, client } = await fixture()
  await client.create(createInput)
  await client.stop('sandbox-one', 'memory')
  const machine = server.machines.get('sandbox-one')
  if (!machine) throw new Error('Missing fake machine.')
  machine.synced = false

  await expect(
    client.resume('sandbox-one', {}, 900, 'cold'),
  ).rejects.toMatchObject({ kind: 'unavailable', status: 503 })
  expect(sent(server, 'POST', '/v1/machines/sandbox-one/stop')).toEqual([])
  expect(sent(server, 'POST', '/v1/machines/sandbox-one/start')).toEqual([])

  machine.synced = true
  await expect(client.resume('sandbox-one', {}, 900, 'cold')).resolves.toEqual({
    id: 'sandbox-one',
    state: 'ready',
  })

  const stops = sent(server, 'POST', '/v1/machines/sandbox-one/stop')
  expect(stops.map(({ body }) => body)).toEqual([{ discardMemory: true }])
  expect(sent(server, 'POST', '/v1/machines/sandbox-one/start')).toHaveLength(1)
  expect(machine.processesPreserved).toBeUndefined()
})

it('waits for a memory stop in progress before a cold resume discards the memory', async () => {
  const { server, client } = await fixture()
  await client.create(createInput)
  server.operations.states = ['running']
  await expect(client.stop('sandbox-one', 'memory')).resolves.toEqual({
    id: 'sandbox-one',
    state: 'archiving',
  })
  server.operations.states = []

  await expect(client.resume('sandbox-one', {}, 900, 'cold')).resolves.toEqual({
    id: 'sandbox-one',
    state: 'ready',
  })

  expect(
    sent(server, 'POST', '/v1/machines/sandbox-one/stop').map(
      ({ body }) => body,
    ),
  ).toEqual([{ discardMemory: true }])
  expect(server.machines.get('sandbox-one')?.processesPreserved).toBeUndefined()
})

it('saves a snapshot of a paused build machine only after it discards the memory', async () => {
  const { server, client } = await fixture()
  await client.create(createInput)
  await client.stop('sandbox-one', 'memory')

  await expect(
    client.saveSnapshot('sandbox-one', 'org-image'),
  ).resolves.toMatchObject({ status: 'ready' })

  expect(
    sent(server, 'POST', '/v1/machines/sandbox-one/stop').map(
      ({ body }) => body,
    ),
  ).toEqual([{ discardMemory: true }])
  expect(server.machines.get('sandbox-one')?.memory).toBe(false)
})
