import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  PlanKind,
  type Mutant,
  type MutantResult,
  type MutantTestPlan,
} from '@stryker-mutator/api/core'
import { readStrykerEvents } from './result.ts'
import { EVENTS_VARIABLE, MutationReportReporter } from './stryker-reporter.ts'

const runMutant: Mutant = {
  id: '1',
  fileName: '/repository/src/rows.ts',
  location: { start: { line: 12, column: 3 }, end: { line: 12, column: 9 } },
  mutatorName: 'BooleanLiteral',
  replacement: 'false',
  coveredBy: ['src/rows.test.ts#rows > scrolls'],
  static: false,
}

const plans: MutantTestPlan[] = [
  {
    plan: PlanKind.Run,
    mutant: runMutant,
    netTime: 20,
    runOptions: {
      timeout: 10_000,
      disableBail: false,
      activeMutant: runMutant,
      sandboxFileName: '/repository/src/rows.ts',
      mutantActivation: 'runtime',
      reloadEnvironment: false,
    },
  },
  {
    plan: PlanKind.EarlyResult,
    mutant: {
      id: '2',
      fileName: '/repository/src/rows.ts',
      location: { start: { line: 3, column: 1 }, end: { line: 3, column: 8 } },
      mutatorName: 'StringLiteral',
      replacement: '""',
      static: true,
      status: 'Ignored',
    },
  },
]

const tested: MutantResult = { ...runMutant, status: 'Survived' }

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('StrykerJS event file', () => {
  it('gives the planned and tested mutants that the reporter plugin writes to the reader', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mutation-events-'))
    const path = join(root, 'root', 'stryker-events.jsonl')
    vi.stubEnv(EVENTS_VARIABLE, path)
    try {
      const reporter = new MutationReportReporter()
      reporter.onMutationTestingPlanReady({ mutantPlans: plans })
      reporter.onMutantTested(tested)

      const events = readStrykerEvents(path)
      const planned = {
        id: '1',
        file: '/repository/src/rows.ts',
        line: 12,
        mutator: 'BooleanLiteral',
        replacement: 'false',
        static: false,
      }
      expect(events.plans).toEqual([
        planned,
        {
          id: '2',
          file: '/repository/src/rows.ts',
          line: 3,
          mutator: 'StringLiteral',
          replacement: '""',
          status: 'Ignored',
          static: true,
        },
      ])
      expect(events.tested).toEqual([{ ...planned, status: 'Survived' }])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
