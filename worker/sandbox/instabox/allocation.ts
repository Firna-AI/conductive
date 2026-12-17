import type { CreateObserver, Sandbox, SandboxStart } from '../provider'
import { ProviderAllocationAbsent, ProviderError } from '../errors'
import type { InstaboxContext } from './context'
import { writeEnvironment } from './environment'
import { pendingOperation } from './errors'
import {
  awaitOperation,
  getMachine,
  operationMachine,
  requireSucceeded,
} from './operations'
import { readMachine, readOperation, sandboxOf } from './parsers'
import { readSnapshotRecord } from './snapshot-data'

/** The `/data` disk of each machine, which holds the home folder. */
const DATA_DISK_GIB = 55
const CREATE_POLLS = 3

/**
 * A unique lowercase machine name for one create request:
 * a readable part of the app's name and a digest of the account and key.
 */
async function machineName(
  context: InstaboxContext,
  input: SandboxStart,
): Promise<string> {
  const digest = new Uint8Array(
    await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(
        JSON.stringify([context.accountId, input.idempotencyKey]),
      ),
    ),
  )
  const hex = [...digest.subarray(0, 6)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
  const slug = (input.name ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)
    .replace(/^-+|-+$/g, '')
  return `${slug || 'conductive'}-${hex}`
}

async function snapshotFor(
  context: InstaboxContext,
  input: SandboxStart,
): Promise<string> {
  if (input.snapshotName === undefined) return context.baseSnapshotId
  const row = await readSnapshotRecord(
    context.db,
    context.accountId,
    input.snapshotName,
  )
  if (!row || row.state === 'deleted') throw new ProviderError('not_found', 404)
  if (row.state !== 'ready' || !row.snapshotId) return pendingOperation()
  return row.snapshotId
}

/**
 * Sends the create. Its key is the app's key, so a retry gets the first
 * reply. The body has no `env`, no stored secret, and no disk size. The
 * idle pause is off, and the run limit is the backstop of the provider.
 */
async function dispatchCreate(
  context: InstaboxContext,
  input: SandboxStart,
  name: string,
  snapshotId: string,
) {
  const reply = await context.control.json(
    { operation: 'createMachine' },
    {
      idempotencyKey: input.idempotencyKey,
      body: {
        name,
        snapshotId,
        metadata: {
          ...input.labels,
          conductive_account: context.accountId,
          conductive_request: input.idempotencyKey,
          ...(input.name === undefined ? {} : { conductive_name: input.name }),
        },
        vault: false,
        secrets: [],
        envSecrets: [],
        autoSuspendAfterSeconds: 0,
        maxRunMinutes: Math.max(1, Math.ceil(input.ttlSeconds / 60)),
      },
    },
  )
  return readOperation(reply.value)
}

async function growDisk(context: InstaboxContext, id: string): Promise<void> {
  const reply = await context.control.json(
    { operation: 'updateMachine', machineId: id },
    {
      body: { persistentDiskGiB: DATA_DISK_GIB },
      idempotencyKey: crypto.randomUUID(),
    },
  )
  readMachine(reply.value, id)
}

/** Runs each part with no timing, for a create that nobody measures. */
const UNOBSERVED: CreateObserver = { part: (_name, call) => call() }

/**
 * Creates and sets up one machine. Each part reports to the observer, so
 * that the step records show which part of a create takes the time.
 */
export async function createSandbox(
  context: InstaboxContext,
  input: SandboxStart,
  observer: CreateObserver = UNOBSERVED,
): Promise<Sandbox> {
  if (!Number.isSafeInteger(input.ttlSeconds) || input.ttlSeconds < 1)
    throw new ProviderError('invalid_request', 400)
  const name = await machineName(context, input)
  const snapshotId = await observer.part('snapshot', () =>
    snapshotFor(context, input),
  )
  const dispatched = await observer.part('dispatch', () =>
    dispatchCreate(context, input, name, snapshotId),
  )
  const machine = await observer.part('boot', async () => {
    const operation = await awaitOperation(context, dispatched.id, CREATE_POLLS)
    requireSucceeded(operation)
    if (operation.state !== 'succeeded') return pendingOperation()
    const created = await operationMachine(context, operation)
    // A machine that runs but still boots ends the boot part as failed.
    if (created.state === 'running' && !created.ready) return pendingOperation()
    return created
  })
  // A replay of an older create returns a stopped machine without setup.
  if (machine.state !== 'running') return sandboxOf(machine)
  if (machine.persistentDiskGiB < DATA_DISK_GIB)
    await observer.part('disk', () => growDisk(context, machine.id))
  await observer.part('environment', () =>
    writeEnvironment(context, machine.id, input.env ?? {}),
  )
  return { id: machine.id, state: 'ready' }
}

/**
 * Finds the machine of a create for cleanup, with no guest setup. The
 * unique name finds a live machine. Otherwise the replay of the same create
 * binds its key, so no later request with that key can make a machine. A
 * failed create without a machine, or a missing, pending, or deleted
 * snapshot record, proves that no machine can appear.
 */
export async function cleanupAllocation(
  context: InstaboxContext,
  input: SandboxStart,
): Promise<Sandbox> {
  const name = await machineName(context, input)
  try {
    const reply = await context.control.json({
      operation: 'getMachine',
      machineId: name,
    })
    return { id: readMachine(reply.value).id, state: 'provisioned' }
  } catch (error) {
    if (!(error instanceof ProviderError && error.kind === 'not_found'))
      throw error
  }
  let snapshotId: string
  try {
    snapshotId = await snapshotFor(context, input)
  } catch (error) {
    if (error instanceof ProviderError) throw new ProviderAllocationAbsent()
    throw error
  }
  const dispatched = await dispatchCreate(context, input, name, snapshotId)
  const operation = await awaitOperation(context, dispatched.id, CREATE_POLLS)
  if (operation.state === 'succeeded')
    return { id: operation.machineId, state: 'provisioned' }
  if (operation.state !== 'failed') return pendingOperation()
  try {
    const machine = await getMachine(context, operation.machineId)
    return { id: machine.id, state: 'provisioned' }
  } catch (error) {
    if (error instanceof ProviderError && error.kind === 'not_found')
      throw new ProviderAllocationAbsent()
    throw error
  }
}
