import { describe, expect, it } from 'vitest'
import { buildLanguageResult } from './result.ts'
import { parseCargoOutputs } from './cargo-result.ts'

describe('cargo-mutants output mapping', () => {
  it('maps the mutant list and finished outcomes to total and tested counts', () => {
    const mutants = [
      {
        name: 'src/lib.rs:10:5: replace value with None',
        file: 'src/lib.rs',
        genre: 'FnValue',
        replacement: 'None',
        span: { start: { line: 10, column: 5 }, end: { line: 10, column: 9 } },
      },
      {
        name: 'src/lib.rs:12:5: replace value with Some(0)',
        file: 'src/lib.rs',
        genre: 'FnValue',
        replacement: 'Some(0)',
        span: { start: { line: 12, column: 5 }, end: { line: 12, column: 9 } },
      },
    ]
    const outcomes = {
      outcomes: [
        {
          scenario: { Mutant: mutants[0] },
          summary: 'CaughtMutant',
        },
      ],
    }

    const outputs = parseCargoOutputs(mutants, outcomes)
    const result = buildLanguageResult(
      'rust',
      'stopped-early',
      0,
      outputs.all,
      outputs.tested,
    )

    expect(result.total).toBe(2)
    expect(result.tested).toBe(1)
    expect(result.counts.untested).toBe(1)
  })
})
