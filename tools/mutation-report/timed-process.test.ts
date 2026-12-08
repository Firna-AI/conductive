import { EventEmitter, once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COMMENT_PLACE, renderMutationReport } from './render.ts'
import { combineLanguageResults } from './result.ts'
import { emptyLanguageResult, exitOutcome, STRYKER } from './shared.ts'
import { reportRunWith } from './test-support/report-runs.ts'
import {
  runTimedProcess,
  type TimedProcessResult,
  type ToolProcess,
} from './timed-process.ts'

class FakeTool extends EventEmitter implements ToolProcess {
  readonly stdout = new PassThrough()
  readonly stderr = new PassThrough()
  readonly signals: NodeJS.Signals[] = []

  kill(signal: NodeJS.Signals): boolean {
    this.signals.push(signal)
    return true
  }

  /**
   * Writes the log of the tool and ends its output, as a real process does
   * before it closes. Each test gives its log text here.
   */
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

let root = ''

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mutation-timed-'))
})

afterEach(async () => {
  vi.useRealTimers()
  await rm(root, { recursive: true, force: true })
})

/** Runs the fake tool with a time limit of 60 seconds. */
function runTool(tool: FakeTool): Promise<TimedProcessResult> {
  return runTimedProcess(
    {
      command: 'cargo',
      arguments: ['mutants'],
      logPath: join(root, 'tool.log'),
      remainingMs: 60_000,
    },
    () => tool,
  )
}

describe('time limit of a mutation tool', () => {
  it('sends SIGINT at the time limit and SIGKILL 5 seconds later', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const tool = new FakeTool()
    const finished = runTool(tool)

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
  })

  it('gives the error text when the tool does not start', async () => {
    const tool = new FakeTool()
    const finished = runTool(tool)

    tool.emit('error', new Error('spawn cargo ENOENT'))
    expect(await finished).toEqual({
      code: null,
      signal: null,
      timedOut: false,
      log: 'spawn cargo ENOENT',
    })
    expect(tool.signals).toEqual([])
  })

  const exits: [string, (tool: FakeTool) => Promise<void>][] = [
    [
      'a close before the time limit',
      async (tool) => {
        await tool.endOutput('tested 3 mutants\n')
        tool.emit('close', 0, null)
      },
    ],
    [
      'an error',
      async (tool) => {
        tool.emit('error', new Error('spawn cargo ENOENT'))
      },
    ],
    [
      'a close between SIGINT and SIGKILL',
      async (tool) => {
        vi.advanceTimersByTime(60_000)
        await tool.endOutput('stopped\n')
        tool.emit('close', 130, null)
      },
    ],
  ]
  for (const [name, exit] of exits) {
    it(`leaves no timer and sends no later signal after ${name}`, async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      const tool = new FakeTool()
      const finished = runTool(tool)

      await exit(tool)
      await finished
      const signals = [...tool.signals]

      expect(vi.getTimerCount()).toBe(0)
      vi.advanceTimersByTime(10 * 60_000)
      expect(tool.signals).toEqual(signals)
    })
  }
})

describe('log tail of a failed mutation tool', () => {
  it('keeps the last 20 lines of the log', async () => {
    const lines = Array.from({ length: 25 }, (_, index) => `line ${index + 1}`)
    const tool = new FakeTool()
    const finished = runTool(tool)

    await tool.endOutput(`${lines.join('\n')}\n`)
    tool.emit('close', 1, null)

    expect((await finished).log).toBe(
      Array.from({ length: 20 }, (_, index) => `line ${index + 6}`).join('\n'),
    )
  })

  it('keeps the end of long log lines, so that one block of the report shows the last lines of two failed projects', async () => {
    const lines = Array.from(
      { length: 25 },
      (_, index) => `line ${index + 1}: ${'x'.repeat(400)}`,
    )
    const tool = new FakeTool()
    const finished = runTool(tool)
    await tool.endOutput(`${lines.join('\n')}\n`)
    tool.emit('close', 1, null)
    const { message } = exitOutcome(STRYKER, await finished)
    const failed = emptyLanguageResult('typescript', 'failed', message)

    const report = renderMutationReport(
      reportRunWith({ typescript: combineLanguageResults([failed, failed]) }),
      COMMENT_PLACE,
    )

    expect(report).toContain('```text\nStryker exited with 1.\n')
    expect(report).toContain(`${lines[24]}\n\nStryker exited with 1.\n`)
    expect(report).toContain(`${lines[23]}\n${lines[24]}\n\`\`\``)
    expect(report).not.toContain('The block leaves out')
  })
})
