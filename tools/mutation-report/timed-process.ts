import { createWriteStream, readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'

export interface TimedProcessResult {
  code: number | null
  signal: NodeJS.Signals | null
  timedOut: boolean
  log: string
}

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

export function runTimedProcess(input: {
  command: string
  arguments: readonly string[]
  cwd?: string
  environment?: NodeJS.ProcessEnv
  logPath: string
  remainingMs: number
}): Promise<TimedProcessResult> {
  const stream = createWriteStream(input.logPath)
  const child = spawn(input.command, input.arguments, {
    cwd: input.cwd,
    env: input.environment,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  child.stdout.pipe(stream)
  child.stderr.pipe(stream)
  return new Promise((resolve) => {
    let timedOut = false
    let graceTimer: NodeJS.Timeout | undefined
    const deadlineTimer = setTimeout(
      () => {
        timedOut = true
        child.kill('SIGINT')
        graceTimer = setTimeout(() => child.kill('SIGKILL'), 5_000)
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
