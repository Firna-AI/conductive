import { describe, expect, it } from 'vitest'
import { buildLanguageResult, type ParsedMutant } from './result.ts'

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
