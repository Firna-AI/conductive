import { expect, it } from 'vitest'

import { ProviderAllocationAbsent, ProviderError } from '../errors'
import {
  accountId,
  createInput,
  helperCommands,
  instaboxFixture,
  sent,
} from './client.test-support'
import { runningMachine } from './contract-capabilities.test-support'
import { claimSnapshot, recordSnapshot, retireSnapshot } from './snapshot-data'

const fixture = instaboxFixture()

it('keeps the cleanup client from each call that wakes, changes, or commands a machine', async () => {
  const { server, cleanup } = await fixture()
  runningMachine(server)
  const calls = {
    stop: () => cleanup.stop('sandbox-one', 'cold'),
    resume: () =>
      cleanup.resume('sandbox-one', { WORKSPACE_TOKEN: 'kept' }, 60, 'memory'),
    setAutoStop: () => cleanup.setAutoStop('sandbox-one', 60),
    saveSnapshot: () => cleanup.saveSnapshot('sandbox-one', 'org-image'),
    privatePort: () => cleanup.privatePort('sandbox-one', 7681, 'network'),
    fileInfo: () => cleanup.fileInfo('sandbox-one', '/home/user/note.txt'),
    readFile: () => cleanup.readFile('sandbox-one', '/home/user/note.txt', 64),
    runCommand: () => cleanup.runCommand('sandbox-one', 'must not run'),
    startCommand: () => cleanup.startCommand('sandbox-one', 'must not run'),
    getCommandStatus: () =>
      cleanup.getCommandStatus('sandbox-one', 1234, {
        stdoutOffset: 0,
        stderrOffset: 0,
      }),
  }

  const outcomes: Record<string, unknown> = {}
  for (const [name, call] of Object.entries(calls))
    outcomes[name] = await call().then(
      () => 'resolved',
      (error: unknown) =>
        error instanceof ProviderError
          ? `${error.kind} ${error.status} ${error.providerCode}`
          : 'another error',
    )

  expect(outcomes).toEqual(
    Object.fromEntries(
      Object.keys(calls).map((name) => [
        name,
        'unavailable 501 unsupported_operation',
      ]),
    ),
  )
  expect(server.requests).toEqual([])
})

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

it('proves absence for an image that is missing, pending, or deleted, without a request to create', async () => {
  const { server, cleanup, harness } = await fixture()
  const db = harness.env.DB
  await claimSnapshot(db, accountId, 'image-pending', 'sandbox-one')
  await recordSnapshot(db, accountId, 'image-pending', 'sn_pending', 'pending')
  await claimSnapshot(db, accountId, 'image-deleted', 'sandbox-one')
  await recordSnapshot(db, accountId, 'image-deleted', 'sn_deleted', 'ready')
  await retireSnapshot(db, accountId, 'image-deleted')
  const outcomes: Record<string, string> = {}

  // Each case has its own key, so the machine name of one case never finds a
  // machine that another case made.
  for (const snapshotName of [
    'image-never-saved',
    'image-pending',
    'image-deleted',
  ])
    outcomes[snapshotName] = await cleanup
      .create({
        ...createInput,
        idempotencyKey: `request-${snapshotName}`,
        snapshotName,
      })
      .then(
        () => 'created',
        (error: unknown) =>
          error instanceof ProviderAllocationAbsent
            ? 'absent'
            : 'another error',
      )

  expect(outcomes).toEqual({
    'image-never-saved': 'absent',
    'image-pending': 'absent',
    'image-deleted': 'absent',
  })
  expect(sent(server, 'POST', '/v1/machines')).toHaveLength(0)
})
