import { describe, expect, it } from 'vitest'
import type { DiffFile } from './diff.ts'
import {
  CARGO_MUTANTS,
  exitOutcome,
  hasMutationLines,
  STRYKER,
  type RunOutcome,
} from './shared.ts'
import type { TimedProcessResult } from './timed-process.ts'
import type { MutationLanguage } from './types.ts'

function exit(
  code: number | null,
  fields: Partial<TimedProcessResult> = {},
): TimedProcessResult {
  return {
    code,
    signal: null,
    timedOut: false,
    log: 'last log line',
    ...fields,
  }
}

const timeLimit: RunOutcome = {
  status: 'stopped-early',
  message: 'The mutation run stopped at its time limit.',
}

describe('exit rule of the mutation tools', () => {
  it('counts a cargo-mutants exit with 0, 2, or 3 as complete, and each other exit as failed', () => {
    const cases: [string, TimedProcessResult, RunOutcome][] = [
      ['exit 0', exit(0), { status: 'complete' }],
      ['exit 2, missed mutants', exit(2), { status: 'complete' }],
      ['exit 3, timeouts', exit(3), { status: 'complete' }],
      [
        'exit 4, failed baseline',
        exit(4),
        {
          status: 'failed',
          message: 'cargo-mutants exited with 4.\nlast log line',
        },
      ],
      [
        'stop at the time limit',
        exit(null, { signal: 'SIGINT', timedOut: true }),
        timeLimit,
      ],
      [
        'spawn error',
        exit(null, { log: 'spawn cargo ENOENT' }),
        {
          status: 'failed',
          message:
            'cargo-mutants exited with an unknown error.\nspawn cargo ENOENT',
        },
      ],
    ]
    for (const [name, child, outcome] of cases) {
      expect(exitOutcome(CARGO_MUTANTS, child), name).toEqual(outcome)
    }
  })

  it('counts only a StrykerJS exit with 0 as complete', () => {
    const cases: [string, TimedProcessResult, RunOutcome][] = [
      ['exit 0', exit(0), { status: 'complete' }],
      [
        'exit 1',
        exit(1),
        { status: 'failed', message: 'Stryker exited with 1.\nlast log line' },
      ],
      [
        'exit 2',
        exit(2),
        { status: 'failed', message: 'Stryker exited with 2.\nlast log line' },
      ],
      [
        'killed by a signal',
        exit(null, { signal: 'SIGTERM' }),
        {
          status: 'failed',
          message: 'Stryker exited with SIGTERM.\nlast log line',
        },
      ],
      [
        'stop at the time limit',
        exit(null, { signal: 'SIGKILL', timedOut: true }),
        timeLimit,
      ],
    ]
    for (const [name, child, outcome] of cases) {
      expect(exitOutcome(STRYKER, child), name).toEqual(outcome)
    }
  })
})

describe('changed-lines rule', () => {
  it('finds the changed lines that a run of each language mutates', () => {
    const changed = (path: string): DiffFile => ({ path, changedLines: [3] })
    const cases: [MutationLanguage, DiffFile[], boolean][] = [
      ['typescript', [changed('src/chat/rows.ts')], true],
      ['typescript', [changed('runner/sdk-helper/src/main.ts')], true],
      [
        'typescript',
        [changed('src/chat/rows.test.ts'), changed('worker/dev/fake.ts')],
        false,
      ],
      ['typescript', [changed('runner/sdk-helper/test-support/sdk.ts')], false],
      ['typescript', [changed('crates/x/src/lib.rs')], false],
      ['typescript', [{ path: 'src/chat/rows.ts', changedLines: [] }], false],
      ['rust', [changed('crates/x/src/lib.rs')], true],
      ['rust', [changed('src/chat/rows.ts')], false],
      ['rust', [{ path: 'crates/x/src/lib.rs', changedLines: [] }], false],
    ]
    for (const [language, files, expected] of cases) {
      const name = `${language}: ${files.map((file) => file.path).join(', ')}`
      expect(
        hasMutationLines(language, files, '/missing-repository'),
        name,
      ).toBe(expected)
    }
  })
})
