import { createWriteStream, readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import type { Readable } from 'node:stream'
import { CODE_BLOCK_CHARACTERS, lastCharacters } from './markdown.ts'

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

/** The most lines of the log that the failure text keeps. */
const TAIL_LINES = 20

/**
 * The most characters of the log that the failure text keeps. The report
 * joins the failure texts of both Vitest projects in one code block, so it
 * has room for two tails and their sentences.
 */
const TAIL_CHARACTERS = Math.floor(CODE_BLOCK_CHARACTERS / 2) - 200

/** The end of the log, where the error usually is. */
function tail(text: string): string {
  const lines = text.trim().split('\n')
  return lastCharacters(
    lines.slice(Math.max(0, lines.length - TAIL_LINES)).join('\n'),
    TAIL_CHARACTERS,
  )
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
    let ended = false
    let graceTimer: NodeJS.Timeout | undefined
    // Neither timer keeps the script alive. The running tool does.
    const deadlineTimer = setTimeout(
      () => {
        timedOut = true
        child.kill('SIGINT')
        graceTimer = setTimeout(
          () => child.kill('SIGKILL'),
          KILL_GRACE_MS,
        ).unref()
      },
      Math.max(1, input.remainingMs),
    ).unref()
    // The one end of a run. Node emits `close` after `error` when the tool
    // does not start, so the second event finds the run ended.
    const end = (
      exit: Pick<TimedProcessResult, 'code' | 'signal'>,
      errorText?: string,
    ): void => {
      if (ended) return
      ended = true
      clearTimeout(deadlineTimer)
      clearTimeout(graceTimer)
      stream.end(() =>
        resolve({
          ...exit,
          timedOut,
          log: errorText ?? tail(readLog(input.logPath)),
        }),
      )
    }
    child.once('error', (error) =>
      end({ code: null, signal: null }, error.message),
    )
    child.once('close', (code, signal) => end({ code, signal }))
  })
}
