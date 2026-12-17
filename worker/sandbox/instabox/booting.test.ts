import { expect, it } from 'vitest'

import type { FakeInstabox } from '../../test-support/fake-instabox'
import type { CreateObserver } from '../provider'
import { createInput, instaboxFixture, sent } from './client.test-support'

const fixture = instaboxFixture()

/** Ends the boot of the fake machine, as Instabox reports it ready. */
function bootEnds(server: FakeInstabox) {
  const machine = server.machines.get('sandbox-one')
  if (!machine) throw new Error('Missing fake machine.')
  machine.ready = true
}

it('gives 503 while a created machine still boots, and a retry of the create returns it ready', async () => {
  const { server, client } = await fixture()
  server.operations.states = ['queued', 'running']

  await expect(client.create(createInput)).rejects.toMatchObject({
    kind: 'unavailable',
    status: 503,
  })
  server.operations.states = []
  server.stillBooting = true
  await expect(client.create(createInput)).rejects.toMatchObject({
    kind: 'unavailable',
    status: 503,
  })
  expect(sent(server, 'POST', '/v1/machines/sandbox-one/exec')).toEqual([])
  bootEnds(server)

  await expect(client.create(createInput)).resolves.toEqual({
    id: 'sandbox-one',
    state: 'ready',
  })
})

it('gives 503 while a started machine still boots, and the retry finds it ready without a second start', async () => {
  const { server, client } = await fixture()
  await client.create(createInput)
  await client.stop('sandbox-one', 'cold')
  server.stillBooting = true

  await expect(
    client.resume('sandbox-one', {}, 900, 'cold'),
  ).rejects.toMatchObject({ kind: 'unavailable', status: 503 })
  bootEnds(server)
  await expect(client.resume('sandbox-one', {}, 900, 'cold')).resolves.toEqual({
    id: 'sandbox-one',
    state: 'ready',
  })

  expect(sent(server, 'POST', '/v1/machines/sandbox-one/start')).toHaveLength(1)
})

it('reports each part of a create in order, and no setup part while the machine boots', async () => {
  const { server, client } = await fixture()
  const parts: string[] = []
  const observer: CreateObserver = {
    part: async (name, call) => {
      parts.push(name)
      return call()
    },
  }
  server.stillBooting = true

  await expect(client.create(createInput, observer)).rejects.toMatchObject({
    status: 503,
  })
  expect(parts).toEqual(['snapshot', 'dispatch', 'boot'])
  bootEnds(server)
  parts.length = 0
  await client.create(createInput, observer)

  expect(parts).toEqual(['snapshot', 'dispatch', 'boot', 'disk', 'environment'])
})
