import type {
  CommandOffsets,
  CommandResult,
  CommandStatus,
  StartedCommand,
} from '../provider'
import { ProviderError } from '../errors'
import { ResponseBudget } from '../machine/budgets'
import { enforceCommandJson } from '../machine/command-json'
import { supervisorPaths } from '../machine/command-paths'
import {
  getCommandStatus as getMachineCommandStatus,
  startCommand as startMachineCommand,
  type MachineCommandContext,
} from '../machine/commands'
import type { InstaboxContext } from './context'
import { streamExec } from './exec'
import { guestSession, type GuestSession } from './session'

/** The home folder of the app's user, as on the other providers. */
const HOME = '/home/user'
const COMMAND_SECONDS = 600

function commandContext(session: GuestSession): MachineCommandContext {
  return {
    files: session.files,
    paths: supervisorPaths,
    process: session.guest,
  }
}

/**
 * A waiting command as one streamed exec, with the 18 MiB budget and a
 * 600-second limit. The machine's user runs it with bash.
 */
export async function runCommand(
  context: InstaboxContext,
  sandboxId: string,
  command: string,
): Promise<CommandResult> {
  const session = await guestSession(context, sandboxId)
  const output = { stdout: '', stderr: '' }
  let result: CommandResult | null = null
  for await (const event of streamExec(
    context,
    session.machine,
    { cmd: command, cwd: HOME, timeoutSeconds: COMMAND_SECONDS },
    new ResponseBudget('command'),
  )) {
    if (event.kind === 'output') output[event.stream] += event.text
    else
      result = {
        exitCode: event.exitCode,
        timedOut: event.timedOut,
        ...output,
      }
  }
  if (!result) throw new ProviderError('unavailable', 503)
  enforceCommandJson(result)
  return result
}

/** A detached command through the shared supervisor. */
export async function startCommand(
  context: InstaboxContext,
  sandboxId: string,
  command: string,
): Promise<StartedCommand> {
  return startMachineCommand(
    commandContext(await guestSession(context, sandboxId)),
    command,
  )
}

/** Detached output from the supervisor's files at saved byte offsets. */
export async function getCommandStatus(
  context: InstaboxContext,
  sandboxId: string,
  processId: number,
  offsets: CommandOffsets,
): Promise<CommandStatus> {
  return getMachineCommandStatus(
    commandContext(await guestSession(context, sandboxId)),
    processId,
    offsets,
  )
}
