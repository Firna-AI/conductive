import { isRecord } from '../../http'
import { ProviderError } from '../errors'
import type { CommandOffsets, CommandStatus } from '../provider'
import type { ResponseBudget } from './budgets'
import { enforceCommandJson } from './command-json'
import { commandOutputs } from './command-output'
import type { MachineFileSession } from './file-content'
import { jsonFile } from './file-content'

export type CommandFileName = 'meta.json' | 'exit.json' | 'stdout' | 'stderr'

export interface MachineCommandPaths {
  commandFile(processId: number, name: CommandFileName): string
  processStat(processId: number): string
}

function invalidResponse(): never {
  throw new ProviderError('invalid_response', 502)
}

function lost(processId: number): CommandStatus {
  return {
    processId,
    state: 'lost',
    running: false,
    exitCode: null,
    timedOut: null,
    stdout: '',
    stderr: '',
    stdoutOffset: 0,
    stderrOffset: 0,
    stdoutNextOffset: 0,
    stderrNextOffset: 0,
    more: false,
  }
}

async function alive(
  session: MachineFileSession,
  paths: MachineCommandPaths,
  pid: number,
  ticks: string,
  budget: ResponseBudget,
): Promise<boolean> {
  let response: Response
  try {
    response = await session.read(paths.processStat(pid), budget)
  } catch (error) {
    if (error instanceof ProviderError && error.kind === 'not_found')
      return false
    throw error
  }
  const text = new TextDecoder().decode(await budget.read(response.body, 4096))
  const boundary = text.lastIndexOf(') ')
  if (boundary < 0) return invalidResponse()
  return (
    text
      .slice(boundary + 2)
      .trim()
      .split(/\s+/)[19] === ticks
  )
}

export async function commandStatus(
  session: MachineFileSession,
  paths: MachineCommandPaths,
  processId: number,
  offsets: CommandOffsets,
  budget: ResponseBudget,
  complete = false,
): Promise<CommandStatus> {
  // Both records are read at the same time, because each file read of
  // some providers takes seconds. The command record decides first: the
  // exit read, and its error, count only when that record is valid.
  const exitRead = jsonFile(
    session,
    paths.commandFile(processId, 'exit.json'),
    budget,
  ).then(
    (value) => ({ value }),
    (error: unknown) => ({ error }),
  )
  const meta = await jsonFile(
    session,
    paths.commandFile(processId, 'meta.json'),
    budget,
  )
  if (meta === undefined) return lost(processId)
  if (
    !isRecord(meta) ||
    meta.processId !== processId ||
    typeof meta.pid !== 'number' ||
    !Number.isSafeInteger(meta.pid) ||
    meta.pid < 1 ||
    typeof meta.startTicks !== 'string' ||
    !/^\d+$/.test(meta.startTicks)
  )
    return invalidResponse()
  const exit = await exitRead
  if ('error' in exit) throw exit.error
  let end = exit.value
  let state: CommandStatus['state'] = 'running'
  let exitCode: number | null = null
  let timedOut: boolean | null = null
  if (end === undefined) {
    const running = await alive(
      session,
      paths,
      meta.pid,
      meta.startTicks,
      budget,
    )
    if (!running) {
      state = 'lost'
      end = await jsonFile(
        session,
        paths.commandFile(processId, 'exit.json'),
        budget,
      )
    }
  }
  if (end !== undefined) {
    if (
      !isRecord(end) ||
      end.processId !== processId ||
      typeof end.exitCode !== 'number' ||
      !Number.isSafeInteger(end.exitCode) ||
      (end.timedOut !== null && typeof end.timedOut !== 'boolean')
    )
      return invalidResponse()
    state = 'exited'
    exitCode = end.exitCode
    timedOut = end.timedOut
  }
  const { stdout, stderr } = await commandOutputs(
    session,
    {
      stdout: paths.commandFile(processId, 'stdout'),
      stderr: paths.commandFile(processId, 'stderr'),
    },
    offsets,
    budget,
    state !== 'running',
    complete,
  )
  const status: CommandStatus = {
    processId,
    state,
    running: state === 'running',
    exitCode,
    timedOut,
    stdout: stdout.text,
    stderr: stderr.text,
    stdoutOffset: stdout.offset,
    stderrOffset: stderr.offset,
    stdoutNextOffset: stdout.next,
    stderrNextOffset: stderr.next,
    more: stdout.more || stderr.more,
  }
  if (!complete) enforceCommandJson(status)
  return status
}
