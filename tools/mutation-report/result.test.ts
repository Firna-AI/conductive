import { describe, expect, it } from 'vitest'
import {
  buildLanguageResult,
  combineLanguageResults,
  type ParsedMutant,
} from './result.ts'
import {
  EMPTY_COUNTS,
  type LanguageResult,
  type MutationRunStatus,
} from './types.ts'

function mutant(id: string, file: string, status: string): ParsedMutant {
  return {
    id,
    file,
    line: 10,
    mutator: 'BooleanLiteral',
    replacement: 'false',
    status,
    static: false,
  }
}

function projectResult(
  status: MutationRunStatus,
  fields: Partial<LanguageResult> = {},
): LanguageResult {
  return {
    language: 'typescript',
    status,
    durationMs: 0,
    total: 0,
    tested: 0,
    counts: { ...EMPTY_COUNTS },
    missed: [],
    noCoverage: [],
    notSeen: [],
    ignoredStatic: 0,
    ...fields,
  }
}

describe('Worker runtime mutation classification', () => {
  it('moves survived and no-coverage runtime mutants into not seen', () => {
    const all = [
      mutant('runtime-survived', 'worker/runtime.ts', 'Survived'),
      mutant('runtime-no-coverage', 'worker/runtime.ts', 'NoCoverage'),
      mutant('other-survived', 'worker/other.ts', 'Survived'),
      mutant('other-no-coverage', 'src/other.ts', 'NoCoverage'),
    ]
    const result = buildLanguageResult('typescript', 'complete', 0, all, all, {
      notSeenFiles: new Set(['worker/runtime.ts']),
    })

    expect(result.notSeen).toHaveLength(2)
    expect(result.counts.notSeen).toBe(2)
    expect(result.missed.map((entry) => entry.id)).toEqual(['other-survived'])
    expect(result.noCoverage.map((entry) => entry.id)).toEqual([
      'other-no-coverage',
    ])
    expect(result.counts.missed + result.counts.noCoverage).toBe(2)
  })
})

describe('static mutant count', () => {
  it('counts only the static mutants that StrykerJS ignored', () => {
    const all = [
      { ...mutant('static-killed', 'src/load.ts', 'Killed'), static: true },
      { ...mutant('static-ignored', 'src/load.ts', 'Ignored'), static: true },
      mutant('comment-ignored', 'src/load.ts', 'Ignored'),
    ]
    const result = buildLanguageResult('typescript', 'complete', 0, all, all)

    expect(result.ignoredStatic).toBe(1)
  })
})

describe('result of the two Vitest projects', () => {
  it('fails when one project fails, and stops early when one stops early', () => {
    const cases: [MutationRunStatus[], MutationRunStatus][] = [
      [['complete', 'failed'], 'failed'],
      [['stopped-early', 'failed'], 'failed'],
      [['complete', 'stopped-early'], 'stopped-early'],
      [['no-changes', 'stopped-early'], 'stopped-early'],
      [['no-changes', 'complete'], 'complete'],
      [['no-changes', 'no-changes'], 'no-changes'],
      [[], 'no-changes'],
    ]
    for (const [statuses, expected] of cases) {
      const results = statuses.map((status) => projectResult(status))
      expect(
        combineLanguageResults(results).status,
        statuses.join(' and ') || 'no project',
      ).toBe(expected)
    }
  })

  it('adds the counts and joins the mutant lists of both projects', () => {
    const missed = mutant('root-missed', 'src/a.ts', 'Survived')
    const noCoverage = mutant('helper-no-coverage', 'src/b.ts', 'NoCoverage')
    const root = projectResult('complete', {
      durationMs: 1_000,
      total: 3,
      tested: 2,
      counts: { ...EMPTY_COUNTS, caught: 1, missed: 1, untested: 1 },
      missed: [missed],
      ignoredStatic: 1,
      relatedTestCount: 10,
      selectedTestCount: 4,
    })
    const helper = projectResult('complete', {
      durationMs: 2_000,
      total: 2,
      tested: 2,
      counts: { ...EMPTY_COUNTS, caught: 1, noCoverage: 1 },
      noCoverage: [noCoverage],
      relatedTestCount: 5,
      selectedTestCount: 5,
    })

    expect(combineLanguageResults([root, helper])).toEqual({
      language: 'typescript',
      status: 'complete',
      durationMs: 3_000,
      total: 5,
      tested: 4,
      counts: {
        ...EMPTY_COUNTS,
        caught: 2,
        missed: 1,
        noCoverage: 1,
        untested: 1,
      },
      missed: [missed],
      noCoverage: [noCoverage],
      notSeen: [],
      ignoredStatic: 1,
      relatedTestCount: 15,
      selectedTestCount: 9,
    })
  })

  it('keeps the text of each project in its own paragraph', () => {
    const root = projectResult('failed', { message: 'root: exit 1\nlog' })
    const helper = projectResult('stopped-early', { message: 'helper: limit' })

    expect(combineLanguageResults([root, helper]).message).toBe(
      'root: exit 1\nlog\n\nhelper: limit',
    )
  })
})
