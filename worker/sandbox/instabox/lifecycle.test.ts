import { expect, it } from 'vitest'

import { ProviderError } from '../errors'
import {
  createInput,
  helperCommands,
  instaboxFixture,
  sent,
} from './client.test-support'
import { runningMachine } from './contract-capabilities.test-support'

const fixture = instaboxFixture()

it('creates a machine with no provider env or secret, then grows its data disk', async () => {
  const { server, client } = await fixture()

  await expect(client.create(createInput)).resolves.toEqual({
    id: 'sandbox-one',
    state: 'ready',
  })

  const [create] = sent(server, 'POST', '/v1/machines')
  expect(create.body).toEqual({
    name: 'workspace-71f1ab948bcb',
    snapshotId: 'sn_base',
    metadata: {
      org: 'org-one',
      conductive_account: 'instabox',
      conductive_request: 'request-one',
      conductive_name: 'Workspace',
    },
    vault: false,
    secrets: [],
    envSecrets: [],
    autoSuspendAfterSeconds: 0,
    maxRunMinutes: 30,
  })
  expect(create.request.headers.get('Idempotency-Key')).toBe('request-one')
  const grow = sent(server, 'PATCH', '/v1/machines/sandbox-one')
  expect(grow.map(({ body }) => body)).toEqual([{ persistentDiskGiB: 55 }])
  expect(grow[0].request.headers.get('Idempotency-Key')).toMatch(/\S/)
  expect(
    server.requests.every(
      (request) =>
        new URL(request.url).origin === 'https://api.instabox.sh' &&
        request.headers.get('X-API-Key') === server.apiKey &&
        request.redirect === 'manual',
    ),
  ).toBe(true)
})

it('writes the env file in one guest call as the user with the values only on its command input', async () => {
  const { server, client } = await fixture()
  const env = { ...createInput.env, GREETING: 'héllo' }
  const content =
    "export 'WORKSPACE_TOKEN=workspace-secret'\nexport 'GREETING=héllo'\n"

  await client.create({ ...createInput, env })

  expect(server.guest.environmentContents).toEqual([content])
  expect(server.guest.helpers.map(({ kind }) => kind)).toEqual([
    'environment_write',
  ])
  const helpers = helperCommands(server)
  expect(helpers.map(({ argv }) => argv.slice(0, 2))).toEqual([
    ['/usr/bin/python3', '-c'],
  ])
  expect(server.guest.helpers[0].helper).toBe(helpers[0].argv.at(-2))
  expect(helpers[0].body).toMatchObject({
    stdin: content,
    noHistory: true,
  })
  for (const value of Object.values(env)) {
    expect(helpers[0].argv.join('\0')).not.toContain(value)
  }
})

it('rejects env input over 1 MiB before calling the write helper', async () => {
  const { server, client } = await fixture()
  const env = { GREETING: 'é'.repeat(524_288) }

  await expect(client.create({ ...createInput, env })).rejects.toMatchObject({
    kind: 'invalid_request',
    status: 400,
  })
  expect(server.guest.helpers.map(({ kind }) => kind)).toEqual([
    'environment_cleanup',
  ])
})

it('maps each machine state to the app state, and a deleted machine to not found', async () => {
  const { server, client } = await fixture()
  runningMachine(server)
  const machine = server.machines.get('sandbox-one')
  if (!machine) throw new Error('Missing fake machine.')
  const states: Record<string, string> = {}

  for (const [state, ready] of [
    ['running', true],
    ['running', false],
    ['creating', false],
    ['starting', false],
    ['resuming', false],
    ['stopping', false],
    ['suspending', false],
    ['deleting', false],
    ['stopped', false],
    ['suspended', false],
    ['deleted', false],
  ] as const) {
    machine.state = state
    machine.ready = ready
    states[ready ? `${state} and ready` : state] = await client
      .get('sandbox-one')
      .then(
        (sandbox) => sandbox.state,
        (error: unknown) =>
          error instanceof ProviderError
            ? `${error.kind} ${error.status}`
            : 'another error',
      )
  }

  expect(states).toEqual({
    'running and ready': 'ready',
    running: 'provisioning',
    creating: 'provisioning',
    starting: 'provisioning',
    resuming: 'provisioning',
    stopping: 'archiving',
    suspending: 'archiving',
    deleting: 'archiving',
    stopped: 'archived',
    suspended: 'archived',
    deleted: 'not_found 404',
  })
})

it('moves the run limit from the server clock and leaves a stopped machine alone', async () => {
  const { server, client } = await fixture()
  await client.create(createInput)
  const machine = server.machines.get('sandbox-one')
  if (!machine) throw new Error('Missing fake machine.')
  machine.runStartedAt = '2026-12-08T09:30:00.000Z'
  const before = sent(server, 'PATCH', '/v1/machines/sandbox-one').length

  await expect(client.setAutoStop('sandbox-one', 1860)).resolves.toEqual({
    id: 'sandbox-one',
    state: 'ready',
  })
  await client.stop('sandbox-one', 'cold')
  await expect(client.setAutoStop('sandbox-one', 1860)).resolves.toEqual({
    id: 'sandbox-one',
    state: 'archived',
  })

  expect(
    sent(server, 'PATCH', '/v1/machines/sandbox-one')
      .slice(before)
      .map(({ body }) => body),
  ).toEqual([{ maxRunMinutes: 61 }])
})

it('resumes a stopped machine with a new run limit and the current env', async () => {
  const { server, client } = await fixture()
  await client.create(createInput)
  await expect(client.stop('sandbox-one', 'cold')).resolves.toEqual({
    id: 'sandbox-one',
    state: 'archived',
  })
  await expect(client.stop('sandbox-one', 'cold')).resolves.toEqual({
    id: 'sandbox-one',
    state: 'archived',
  })

  await expect(
    client.resume('sandbox-one', { WORKSPACE_TOKEN: 'new-token' }, 900, 'cold'),
  ).resolves.toEqual({ id: 'sandbox-one', state: 'ready' })

  const [start] = sent(server, 'POST', '/v1/machines/sandbox-one/start')
  expect(start.request.headers.get('Idempotency-Key')).toMatch(/\S/)
  expect(
    sent(server, 'PATCH', '/v1/machines/sandbox-one').at(-1)?.body,
  ).toEqual({ maxRunMinutes: 15 })
  expect(server.guest.environmentContents.at(-1)).toBe(
    "export 'WORKSPACE_TOKEN=new-token'\n",
  )
})

it('deletes with the confirm header and removes the stored port tokens', async () => {
  const { server, client, harness } = await fixture()
  await client.create(createInput)
  await client.privatePort('sandbox-one', 7681, 'network')

  await client.delete('sandbox-one')
  await client.delete('sandbox-one')

  const [deletion] = sent(server, 'DELETE', '/v1/machines/sandbox-one')
  expect(deletion.request.headers.get('X-Confirm-Delete')).toBe('sandbox-one')
  expect(deletion.request.headers.get('Idempotency-Key')).toMatch(/\S/)
  expect(
    await harness.env.DB.prepare(
      "SELECT COUNT(*) AS count FROM instabox_port_tokens WHERE provider_account = 'instabox'",
    ).first('count'),
  ).toBe(0)
})

it('returns the typed error of a failed create without its provider message', async () => {
  const { server, client } = await fixture()
  server.operationState = 'failed'

  const result = client.create(createInput)

  await expect(result).rejects.toMatchObject({
    kind: 'unavailable',
    status: 503,
    providerCode: 'no_capacity',
    retryAfterSeconds: 60,
  })
  await expect(result).rejects.not.toThrow(server.apiKey)
})
