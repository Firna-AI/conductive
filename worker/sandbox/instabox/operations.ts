import type { InstaboxContext } from './context'
import { codedError } from './errors'
import {
  readMachine,
  readOperation,
  type InstaboxMachine,
  type InstaboxOperation,
} from './parsers'

/** Instabox holds each operation read for at most this long. */
const OPERATION_WAIT = '25s'
const OPERATION_READ_TIMEOUT_MS = 35_000

/**
 * Long-polls an operation until it ends, for at most `polls` reads. It
 * returns the last state that it read, which can still be running.
 */
export async function awaitOperation(
  context: InstaboxContext,
  id: string,
  polls: number,
): Promise<InstaboxOperation> {
  let operation: InstaboxOperation | null = null
  for (let poll = 0; poll < polls; poll++) {
    const reply = await context.control.json(
      { operation: 'getOperation', operationId: id },
      {
        query: new URLSearchParams({ wait: OPERATION_WAIT }),
        timeoutMs: OPERATION_READ_TIMEOUT_MS,
      },
    )
    operation = readOperation(reply.value)
    if (operation.state === 'succeeded' || operation.state === 'failed')
      return operation
  }
  if (!operation) throw new Error('An operation wait needs at least one read.')
  return operation
}

/** Throws the typed error of a failed operation. */
export function requireSucceeded(operation: InstaboxOperation): void {
  if (operation.state === 'failed') throw codedError(operation.error)
}

/**
 * The machine after an operation that succeeded: from the operation when it
 * carries it, else from a new read.
 */
export async function operationMachine(
  context: InstaboxContext,
  operation: InstaboxOperation,
): Promise<InstaboxMachine> {
  if (operation.machine !== undefined)
    return readMachine(operation.machine, operation.machineId)
  return getMachine(context, operation.machineId)
}

export async function getMachine(
  context: InstaboxContext,
  id: string,
): Promise<InstaboxMachine> {
  const reply = await context.control.json({
    operation: 'getMachine',
    machineId: id,
  })
  return readMachine(reply.value, id)
}
