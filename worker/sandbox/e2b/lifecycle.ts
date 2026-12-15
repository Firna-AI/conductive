import type { Sandbox, StopMode } from '../provider'
import { ProviderError } from '../errors'
import type { E2bContext } from './context'
import { deleteSandboxState } from './create-data'
import { readAccess, readPauseMode, readSandbox } from './parsers'
import { saveTrafficToken } from './traffic-tokens'

export async function getSandbox(
  context: E2bContext,
  sandboxId: string,
): Promise<Sandbox> {
  const reply = await context.control.request({ operation: 'get', sandboxId })
  return readSandbox(reply.value, sandboxId)
}

/** Whether the pause of a sandbox kept its memory: E2B's `full` pause. */
async function pausedWithMemory(
  context: E2bContext,
  sandboxId: string,
): Promise<boolean> {
  const reply = await context.control.request({ operation: 'get', sandboxId })
  return readPauseMode(reply.value, sandboxId) === 'full'
}

/**
 * Connects a paused sandbox. A `memory` resume brings back the memory that
 * its pause kept, and boots from the disk when the pause kept none, such
 * as the backstop pause of a sandbox from before memory pauses. A `cold`
 * resume asks for a disk boot, so no program from before the pause runs
 * again.
 */
export async function resumeSandbox(
  context: E2bContext,
  sandboxId: string,
  ttlSeconds: number,
  mode: StopMode,
): Promise<Sandbox> {
  const memory =
    mode === 'memory' && (await pausedWithMemory(context, sandboxId))
  const reply = await context.control.request(
    { operation: 'connect', sandboxId },
    { body: { timeout: ttlSeconds, memory } },
  )
  const access = readAccess(reply.value, sandboxId)
  await saveTrafficToken(context, sandboxId, access.trafficToken)
  return { id: sandboxId, state: 'ready' }
}

/** A `memory` pause keeps the processes. A `cold` pause keeps only the disk. */
export async function stopSandbox(
  context: E2bContext,
  sandboxId: string,
  mode: StopMode,
): Promise<Sandbox> {
  try {
    await context.control.request(
      { operation: 'pause', sandboxId },
      { body: { memory: mode === 'memory' } },
    )
  } catch (error) {
    if (!(error instanceof ProviderError && error.kind === 'conflict'))
      throw error
    const sandbox = await getSandbox(context, sandboxId)
    if (sandbox.state === 'archived' || sandbox.state === 'archiving')
      return sandbox
    throw error
  }
  return getSandbox(context, sandboxId)
}

export async function deleteSandbox(
  context: E2bContext,
  sandboxId: string,
): Promise<void> {
  try {
    await context.control.request({ operation: 'delete', sandboxId })
  } catch (error) {
    if (!(error instanceof ProviderError && error.kind === 'not_found'))
      throw error
  }
  await deleteSandboxState(context.db, context.accountId, sandboxId)
}

export async function setTimeout(
  context: E2bContext,
  sandboxId: string,
  ttlSeconds: number,
): Promise<Sandbox> {
  await context.control.request(
    { operation: 'timeout', sandboxId },
    { body: { timeout: ttlSeconds } },
  )
  return getSandbox(context, sandboxId)
}
