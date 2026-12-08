import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildLanguageResult } from './result.ts'
import { parseCargoOutputs } from './cargo-result.ts'
import { EMPTY_COUNTS } from './types.ts'

// Five mutants and their outcomes, copied from a local run of
// cargo-mutants 27.1.0. One mutant has no outcome, because the run stopped.
function readFixture(name: 'mutants.json' | 'outcomes.json'): unknown {
  const url = new URL(
    `./test-support/cargo-mutants-27.1.0/${name}`,
    import.meta.url,
  )
  return JSON.parse(readFileSync(url, 'utf8'))
}

describe('cargo-mutants output mapping', () => {
  it('gives each outcome its status and counts a mutant with no outcome as untested', () => {
    const outputs = parseCargoOutputs(
      readFixture('mutants.json'),
      readFixture('outcomes.json'),
    )
    const result = buildLanguageResult(
      'rust',
      'stopped-early',
      0,
      outputs.all,
      outputs.tested,
    )

    expect(result.total).toBe(5)
    expect(result.tested).toBe(4)
    expect(result.counts).toEqual({
      ...EMPTY_COUNTS,
      caught: 1,
      timedOut: 1,
      missed: 1,
      unviable: 1,
      untested: 1,
    })
    expect(
      result.missed.map((entry) => [
        entry.file,
        entry.line,
        entry.mutator,
        entry.replacement,
      ]),
    ).toEqual([
      ['crates/cnd-runner/src/filter/service.rs', 100, 'FnValue', 'None'],
    ])
  })

  it('describes each mutant with its cargo-mutants name without the file, line, and column', () => {
    const outputs = parseCargoOutputs(
      readFixture('mutants.json'),
      readFixture('outcomes.json'),
    )

    expect(outputs.all.map((mutant) => mutant.description)).toEqual([
      'replace EventEmitter::changes_delta_generation -> Option<u64> with Some(0)',
      'replace file -> RunnerFileEvent with Default::default()',
      'replace <impl EventEmitter for FilteredEmitter>::changes_delta_generation -> Option<u64> with None',
      'delete match arm WorkspaceToRunner::RunnerWelcome(RunnerWelcome::Welcome{stream_id, confirmed_through, complete_tool_details, changes_deltas, services, ..}) in SavedRunnerLink::receive',
      'delete match arm RunnerEvent::RunnerFileEvent(event) in retain_revision',
    ])
    expect(outputs.tested.map((mutant) => mutant.description)).toContain(
      'replace <impl EventEmitter for FilteredEmitter>::changes_delta_generation -> Option<u64> with None',
    )
  })

  it('keeps only the genre of a mutant whose name has no place', () => {
    const mutant = {
      name: 'replace answer -> u32 with 1',
      file: 'crates/x/src/lib.rs',
      genre: 'FnValue',
      replacement: '1',
      span: { start: { line: 3, column: 5 }, end: { line: 3, column: 7 } },
    }

    expect(parseCargoOutputs([mutant], { outcomes: [] }).all).toEqual([
      {
        id: 'replace answer -> u32 with 1',
        file: 'crates/x/src/lib.rs',
        line: 3,
        mutator: 'FnValue',
        replacement: '1',
        static: false,
      },
    ])
  })
})
