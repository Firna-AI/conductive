import type { Sandbox, StopMode } from '../provider'
import { ProviderError } from '../errors'
import type { InstaboxContext } from './context'
import { pendingOperation } from './errors'
import {
  awaitOperation,
  getMachine,
  operationMachine,
  requireSucceeded,
} from './operations'
import {
  readMachine,
  readOperation,
  sandboxOf,
  type InstaboxMachine,
} from './parsers'
import { deletePortTokens } from './port-tokens'

/** Long polls of one start, about 75 seconds, before the caller retries. */
const START_POLLS = 3

export async function getSandbox(
  context: InstaboxContext,
  id: string,
): Promise<Sandbox> {
  return sandboxOf(await getMachine(context, id))
}

async function change(
  context: InstaboxContext,
  operation: 'startMachine' | 'stopMachine' | 'suspendMachine',
  id: string,
  body: Record<string, unknown> = {},
) {
  const reply = await context.control.json(
    { operation, machineId: id },
    { body, idempotencyKey: crypto.randomUUID() },
  )
  return readOperation(reply.value)
}

/** Waits for the operation in progress on a machine, then reads it again. */
async function settle(
  context: InstaboxContext,
  machine: InstaboxMachine,
  polls: number,
): Promise<InstaboxMachine> {
  if (!machine.operationId) return machine
  const operation = await awaitOperation(context, machine.operationId, polls)
  if (operation.state !== 'succeeded' && operation.state !== 'failed')
    return pendingOperation()
  return getMachine(context, machine.id)
}

/**
 * A cold stop ends the programs and keeps the files. A memory stop suspends
 * the machine with its running programs, so a later start brings them back.
 */
export async function stopSandbox(
  context: InstaboxContext,
  id: string,
  mode: StopMode,
): Promise<Sandbox> {
  try {
    const operation = await awaitOperation(
      context,
      (
        await change(
          context,
          mode === 'memory' ? 'suspendMachine' : 'stopMachine',
          id,
        )
      ).id,
      1,
    )
    requireSucceeded(operation)
    if (operation.state === 'succeeded')
      return sandboxOf(await operationMachine(context, operation))
  } catch (error) {
    if (!(error instanceof ProviderError && error.kind === 'conflict'))
      throw error
    // A paused, stopped, or stopping machine refuses another stop.
    const sandbox = await getSandbox(context, id)
    if (sandbox.state === 'archived' || sandbox.state === 'archiving')
      return sandbox
    throw error
  }
  return getSandbox(context, id)
}

/**
 * Ends the saved memory of a paused machine without a resume, so that its
 * old programs never run again (instabox decision 16 C). Instabox accepts
 * it only after the paused state is saved, so the caller tries again until
 * then.
 */
export async function discardMemory(
  context: InstaboxContext,
  machine: InstaboxMachine,
): Promise<InstaboxMachine> {
  if (machine.synced === false) return pendingOperation()
  const operation = await awaitOperation(
    context,
    (
      await change(context, 'stopMachine', machine.id, {
        discardMemory: true,
      })
    ).id,
    START_POLLS,
  )
  requireSucceeded(operation)
  if (operation.state !== 'succeeded') return pendingOperation()
  return operationMachine(context, operation)
}

/**
 * Boots a machine that does not run and waits until it is ready. A `memory`
 * start on a paused machine brings back its memory. A `cold` start first
 * discards that memory, so the machine boots from its disks. A machine that
 * is still booting after the wait gives 503, and the caller tries again.
 */
export async function startSandbox(
  context: InstaboxContext,
  id: string,
  mode: StopMode,
): Promise<InstaboxMachine> {
  let machine = await settle(
    context,
    await getMachine(context, id),
    START_POLLS,
  )
  if (machine.state === 'deleting' || machine.state === 'deleted')
    throw new ProviderError('not_found', 404)
  if (mode === 'cold' && machine.state === 'suspended')
    machine = await discardMemory(context, machine)
  if (machine.state !== 'running') {
    const operation = await awaitOperation(
      context,
      (await change(context, 'startMachine', id)).id,
      START_POLLS,
    )
    requireSucceeded(operation)
    if (operation.state !== 'succeeded') return pendingOperation()
    machine = await operationMachine(context, operation)
  }
  if (machine.state !== 'running' || !machine.ready) return pendingOperation()
  return machine
}

/** Deletes the machine and its files, then its stored port tokens. */
export async function deleteSandbox(
  context: InstaboxContext,
  id: string,
): Promise<void> {
  try {
    const reply = await context.control.json(
      { operation: 'deleteMachine', machineId: id },
      { idempotencyKey: crypto.randomUUID(), confirmDelete: id },
    )
    const operation = await awaitOperation(
      context,
      readOperation(reply.value).id,
      START_POLLS,
    )
    requireSucceeded(operation)
    if (operation.state !== 'succeeded') return pendingOperation()
  } catch (error) {
    if (!(error instanceof ProviderError && error.kind === 'not_found'))
      throw error
  }
  await deletePortTokens(context, id)
}

/**
 * Moves the backstop of the provider. Instabox pauses a
 * machine after `maxRunMinutes` of its current run, also while it is busy,
 * so the limit becomes the run so far plus `ttlSeconds`, from the clock of
 * Instabox. A machine that does not run keeps its state.
 */
export async function setRunLimit(
  context: InstaboxContext,
  id: string,
  ttlSeconds: number,
): Promise<Sandbox> {
  if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds < 1)
    throw new ProviderError('invalid_request', 400)
  const reply = await context.control.json({
    operation: 'getMachine',
    machineId: id,
  })
  const machine = readMachine(reply.value, id)
  if (machine.state !== 'running') return sandboxOf(machine)
  if (machine.runStartedAt === null)
    throw new ProviderError('invalid_response', 502)
  const date = Date.parse(reply.headers.get('Date') ?? '')
  const now = Number.isFinite(date) ? date : Date.now()
  const elapsed = Math.max(0, now - machine.runStartedAt) / 1000
  const updated = await context.control.json(
    { operation: 'updateMachine', machineId: id },
    {
      body: { maxRunMinutes: Math.ceil((elapsed + ttlSeconds) / 60) },
      idempotencyKey: crypto.randomUUID(),
    },
  )
  return sandboxOf(readMachine(updated.value, id))
}
