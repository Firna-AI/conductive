import { readFileSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlanKind, type Mutant } from '@stryker-mutator/api/core'
import { isRecord, runIdentity } from './shared.ts'
import { EVENTS_VARIABLE, MutationReportReporter } from './stryker-reporter.ts'
import { runStrykerMutation } from './stryker-run.ts'
import type { RunProcess, TimedProcessInput } from './timed-process.ts'
import { EMPTY_COUNTS } from './types.ts'

const files: Record<string, string> = {
  'src/rows.ts': 'export const rows = 1\nexport const more = 2\n',
  'src/rows.test.ts': "import { rows } from './rows.ts'\n",
  'runner/sdk-helper/src/main.ts': 'export const main = 1\n',
}

function addedLine(path: string): string {
  return [
    `diff --git a/${path} b/${path}`,
    `--- a/${path}`,
    `+++ b/${path}`,
    '@@ -1,0 +2 @@',
    '+export const more = 2',
    '',
  ].join('\n')
}

async function repository(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'mutation-stryker-'))
  for (const [path, text] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), text)
  }
  return root
}

function strykerOptions(call: TimedProcessInput): Record<string, unknown> {
  const value: unknown = JSON.parse(readFileSync(call.arguments[1], 'utf8'))
  return isRecord(value) ? value : {}
}

/** A fake StrykerJS that reports through the real reporter plugin. */
function fakeStryker(root: string, calls: TimedProcessInput[]): RunProcess {
  return async (input) => {
    calls.push(input)
    vi.stubEnv(EVENTS_VARIABLE, input.environment?.[EVENTS_VARIABLE])
    const mutant = (id: string): Mutant => ({
      id,
      fileName: join(root, 'src/rows.ts'),
      location: {
        start: { line: 2, column: 21 },
        end: { line: 2, column: 22 },
      },
      mutatorName: 'ArithmeticOperator',
      replacement: '0',
    })
    const reporter = new MutationReportReporter()
    reporter.onMutationTestingPlanReady({
      mutantPlans: ['1', '2'].map((id) => ({
        plan: PlanKind.EarlyResult,
        mutant: { ...mutant(id), status: 'Pending' },
      })),
    })
    reporter.onMutantTested({ ...mutant('1'), status: 'Survived' })
    return { code: 1, signal: null, timedOut: false, log: 'Error: tests broke' }
  }
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('TypeScript mutation run', () => {
  it('runs StrykerJS on the changed lines with the chosen tests, and names the Vitest project in the failure text', async () => {
    const root = await repository()
    try {
      const calls: TimedProcessInput[] = []
      const run = await runStrykerMutation({
        identity: runIdentity('base-commit', 'head-commit', {}),
        diff: addedLine('src/rows.ts'),
        timeLimitMinutes: 20,
        repositoryRoot: root,
        outputDirectory: join(root, 'out'),
        environment: {},
        runProcess: fakeStryker(root, calls),
        now: () => 0,
      })

      expect(calls.map((call) => call.cwd)).toEqual([root])
      expect(strykerOptions(calls[0])).toMatchObject({
        mutate: ['src/rows.ts:2-2'],
        testFiles: ['src/rows.test.ts'],
      })
      expect(run.typescript?.status).toBe('failed')
      expect(run.typescript?.message).toBe(
        'Vitest project root: Stryker exited with 1.\nError: tests broke',
      )
      expect(run.typescript?.counts).toEqual({
        ...EMPTY_COUNTS,
        missed: 1,
        untested: 1,
      })
      expect(run.typescript?.missed.map((entry) => entry.file)).toEqual([
        'src/rows.ts',
      ])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('gives both projects one time limit and names the project that did not start', async () => {
    const root = await repository()
    try {
      let clock = 0
      const calls: TimedProcessInput[] = []
      const stryker = fakeStryker(root, calls)
      const run = await runStrykerMutation({
        identity: runIdentity('base-commit', 'head-commit', {}),
        diff: `${addedLine('src/rows.ts')}${addedLine('runner/sdk-helper/src/main.ts')}`,
        timeLimitMinutes: 20,
        repositoryRoot: root,
        outputDirectory: join(root, 'out'),
        environment: {},
        runProcess: async (input) => {
          clock += input.remainingMs
          return stryker(input)
        },
        now: () => clock,
      })

      expect(calls).toHaveLength(1)
      expect(calls[0].remainingMs).toBe(1_200_000)
      expect(run.typescript?.message).toBe(
        'Vitest project root: Stryker exited with 1.\nError: tests broke' +
          '\n\nVitest project sdk-helper: Time limit reached before this project started.',
      )
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
