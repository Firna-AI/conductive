import { EventEmitter, once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { runTimedProcess, type ToolProcess } from './timed-process.ts'

class FakeTool extends EventEmitter implements ToolProcess {
  readonly stdout = new PassThrough()
  readonly stderr = new PassThrough()
  readonly signals: NodeJS.Signals[] = []

  kill(signal: NodeJS.Signals): boolean {
    this.signals.push(signal)
    return true
  }

  /** Ends the output as a real process does before it closes. */
  async endOutput(text: string): Promise<void> {
    const ended = Promise.all([
      once(this.stdout, 'end'),
      once(this.stderr, 'end'),
    ])
    this.stdout.end(text)
    this.stderr.end()
    await ended
  }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('time limit of a mutation tool', () => {
  it('sends SIGINT at the time limit and SIGKILL 5 seconds later', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mutation-timed-'))
    try {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      const tool = new FakeTool()
      const finished = runTimedProcess(
        {
          command: 'cargo',
          arguments: ['mutants'],
          logPath: join(root, 'tool.log'),
          remainingMs: 60_000,
        },
        () => tool,
      )

      vi.advanceTimersByTime(59_999)
      expect(tool.signals).toEqual([])
      vi.advanceTimersByTime(1)
      expect(tool.signals).toEqual(['SIGINT'])
      vi.advanceTimersByTime(4_999)
      expect(tool.signals).toEqual(['SIGINT'])
      vi.advanceTimersByTime(1)
      expect(tool.signals).toEqual(['SIGINT', 'SIGKILL'])

      await tool.endOutput('tested 3 mutants\n')
      tool.emit('close', null, 'SIGKILL')
      expect(await finished).toEqual({
        code: null,
        signal: 'SIGKILL',
        timedOut: true,
        log: 'tested 3 mutants',
      })
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('gives the error text when the tool does not start', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mutation-timed-'))
    try {
      const tool = new FakeTool()
      const finished = runTimedProcess(
        {
          command: 'cargo',
          arguments: ['mutants'],
          logPath: join(root, 'tool.log'),
          remainingMs: 60_000,
        },
        () => tool,
      )

      tool.emit('error', new Error('spawn cargo ENOENT'))
      expect(await finished).toEqual({
        code: null,
        signal: null,
        timedOut: false,
        log: 'spawn cargo ENOENT',
      })
      expect(tool.signals).toEqual([])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
