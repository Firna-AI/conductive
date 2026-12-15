import { isRecord } from '../../http'
import { ProviderError } from '../errors'
import type {
  CommandOffsets,
  CommandResult,
  CommandStatus,
  StartedCommand,
} from '../provider'
import { ResponseBudget, responseOverflow } from './budgets'
import { commandStatus } from './command-status'
import type { MachineCommandPaths } from './command-status'
import { enforceCommandJson } from './command-json'
import type { MachineFileSession, MachineUser } from './file-content'
import type { MachineProcessRunner } from './process'
import supervisorSource from './command-supervisor.py?raw'

export interface MachineCommandContext {
  readonly files: MachineFileSession
  readonly paths: MachineCommandPaths
  readonly process: MachineProcessRunner
}

async function start(
  context: MachineCommandContext,
  command: string,
  budget: ResponseBudget,
  timeoutSeconds: number,
  user: MachineUser,
  wait: boolean,
): Promise<number> {
  let pid = 0
  let processId = 0
  let ready = ''
  const decoder = new TextDecoder()
  for await (const current of context.process.run(
    supervisorSource,
    { kind: 'command', command, user, timeoutSeconds },
    budget,
    timeoutSeconds,
    'root',
  )) {
    if (current.kind === 'start') pid = current.pid
    if (current.kind === 'data') {
      if (current.stream === 'stderr')
        throw new ProviderError('unavailable', 503)
      ready += decoder.decode(current.bytes, { stream: true })
      if (!ready.includes('\n')) continue
      let value: unknown
      try {
        value = JSON.parse(ready)
      } catch {
        throw new ProviderError('invalid_response', 502)
      }
      if (
        !isRecord(value) ||
        value.pid !== pid ||
        typeof value.processId !== 'number' ||
        !Number.isSafeInteger(value.processId) ||
        value.processId < 1
      )
        throw new ProviderError('invalid_response', 502)
      processId = value.processId
      if (!wait) return processId
    }
    if (current.kind === 'end' && (!current.exited || current.exitCode !== 0))
      throw new ProviderError('unavailable', 503)
  }
  if (!processId) throw new ProviderError('invalid_response', 502)
  return processId
}

export async function runSupervised(
  context: MachineCommandContext,
  command: string,
  timeoutSeconds = 600,
  user: MachineUser = 'user',
): Promise<CommandResult> {
  const budget = new ResponseBudget('command')
  const processId = await start(
    context,
    command,
    budget,
    timeoutSeconds,
    user,
    true,
  )
  const result = await commandStatus(
    context.files,
    context.paths,
    processId,
    { stdoutOffset: 0, stderrOffset: 0 },
    budget,
    true,
  )
  if (result.more) return responseOverflow('command')
  if (
    result.state !== 'exited' ||
    result.exitCode === null ||
    typeof result.timedOut !== 'boolean'
  )
    throw new ProviderError('invalid_response', 502)
  const output: CommandResult = {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.exitCode,
    timedOut: result.timedOut,
  }
  enforceCommandJson(output)
  return output
}

export async function startCommand(
  context: MachineCommandContext,
  command: string,
): Promise<StartedCommand> {
  return {
    processId: await start(
      context,
      command,
      new ResponseBudget('command'),
      0,
      'user',
      false,
    ),
  }
}

export async function getCommandStatus(
  context: MachineCommandContext,
  processId: number,
  offsets: CommandOffsets,
): Promise<CommandStatus> {
  return commandStatus(
    context.files,
    context.paths,
    processId,
    offsets,
    new ResponseBudget('command'),
  )
}
