import { createWriteStream, readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import type { Readable } from 'node:stream'

export interface TimedProcessResult {
  code: number | null
  signal: NodeJS.Signals | null
  timedOut: boolean
  log: string
}

export interface TimedProcessInput {
  command: string
  arguments: readonly string[]
  cwd?: string
  environment?: NodeJS.ProcessEnv
  logPath: string
  remainingMs: number
}

/** Runs a mutation tool with a time limit. Tests give a fake one. */
export type RunProcess = (
  input: TimedProcessInput,
) => Promise<TimedProcessResult>

/** The part of a child process that the time limit uses. */
export interface ToolProcess {
  readonly stdout: Readable
  readonly stderr: Readable
  kill(signal: NodeJS.Signals): boolean
  once(event: 'error', listener: (error: Error) => void): unknown
  once(
    event: 'close',
    listener: (code: number | null, signal: NodeJS.Signals | null) => void,
  ): unknown
}

export type SpawnTool = (input: TimedProcessInput) => ToolProcess

/** The time between SIGINT and SIGKILL at the time limit. */
const KILL_GRACE_MS = 5_000

function tail(text: string): string {
  const lines = text.trim().split('\n')
  return lines.slice(Math.max(0, lines.length - 20)).join('\n')
}

function readLog(path: string): string {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return ''
  }
}

function spawnTool(input: TimedProcessInput): ToolProcess {
  return spawn(input.command, input.arguments, {
    cwd: input.cwd,
    env: input.environment,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

export function runTimedProcess(
  input: TimedProcessInput,
  spawnProcess: SpawnTool = spawnTool,
): Promise<TimedProcessResult> {
  const stream = createWriteStream(input.logPath)
  const child = spawnProcess(input)
  child.stdout.pipe(stream)
  child.stderr.pipe(stream)
  return new Promise((resolve) => {
    let timedOut = false
    let graceTimer: NodeJS.Timeout | undefined
    const deadlineTimer = setTimeout(
      () => {
        timedOut = true
        child.kill('SIGINT')
        graceTimer = setTimeout(() => child.kill('SIGKILL'), KILL_GRACE_MS)
      },
      Math.max(1, input.remainingMs),
    )
    child.once('error', (error) => {
      clearTimeout(deadlineTimer)
      if (graceTimer) clearTimeout(graceTimer)
      stream.end(() =>
        resolve({ code: null, signal: null, timedOut, log: error.message }),
      )
    })
    child.once('close', (code, signal) => {
      clearTimeout(deadlineTimer)
      if (graceTimer) clearTimeout(graceTimer)
      stream.end(() =>
        resolve({ code, signal, timedOut, log: tail(readLog(input.logPath)) }),
      )
    })
  })
}
