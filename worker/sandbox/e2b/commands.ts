import type {
  CommandOffsets,
  CommandResult,
  CommandStatus,
  StartedCommand,
} from '../provider'
import { ProviderError } from '../errors'
import {
  getCommandStatus as getMachineCommandStatus,
  runSupervised as runMachineSupervised,
  startCommand as startMachineCommand,
  type MachineCommandContext,
} from '../machine/commands'
import type {
  CommandFileName,
  MachineCommandPaths,
} from '../machine/command-status'
import type { E2bContext } from './context'
import { envdSession, type EnvdSession } from './envd'
import { pythonProcess } from './process'

const commandPaths: MachineCommandPaths = {
  commandFile(processId: number, name: CommandFileName): string {
    if (!Number.isSafeInteger(processId) || processId < 1)
      throw new ProviderError('invalid_request', 400)
    return `/run/conductive-e2b-commands/${processId}/${name}`
  },
  processStat(pid: number): string {
    if (!Number.isSafeInteger(pid) || pid < 1)
      throw new ProviderError('invalid_request', 400)
    return `/proc/${pid}/stat`
  },
}

function machineContext(session: EnvdSession): MachineCommandContext {
  return {
    files: session,
    paths: commandPaths,
    process: {
      run: (source, config, budget, timeoutSeconds) =>
        pythonProcess(session, source, config, budget, timeoutSeconds),
    },
  }
}

export async function runSupervised(
  context: E2bContext,
  sandboxId: string,
  command: string,
  timeoutSeconds = 600,
  user: 'root' | 'user' = 'user',
): Promise<CommandResult> {
  return runMachineSupervised(
    machineContext(await envdSession(context, sandboxId)),
    command,
    timeoutSeconds,
    user,
  )
}

export async function startCommand(
  context: E2bContext,
  sandboxId: string,
  command: string,
): Promise<StartedCommand> {
  return startMachineCommand(
    machineContext(await envdSession(context, sandboxId)),
    command,
  )
}

export async function getCommandStatus(
  context: E2bContext,
  sandboxId: string,
  processId: number,
  offsets: CommandOffsets,
): Promise<CommandStatus> {
  return getMachineCommandStatus(
    machineContext(await envdSession(context, sandboxId)),
    processId,
    offsets,
  )
}
