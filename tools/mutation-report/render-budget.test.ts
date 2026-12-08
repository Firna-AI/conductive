import { Buffer } from 'node:buffer'
import { describe, expect, it } from 'vitest'
import { COMMENT_PLACE, renderMutationReport, SUMMARY_PLACE } from './render.ts'
import {
  languageResult,
  manyEntries,
  mutationEntry,
  reportRunWith,
} from './test-support/report-runs.ts'

const blob = 'https://github.com/conductive/conductive/blob/head-commit'

function fileLines(report: string): string[] {
  return report.split('\n').filter((line) => line.startsWith('- '))
}

function entryLines(report: string): string[] {
  return report.split('\n').filter((line) => line.startsWith('  - '))
}

describe('size budget of the report', () => {
  it('shows each file, and as many single mutants as fit in the comment', () => {
    const missed = manyEntries(300, 3, { replacement: 'x'.repeat(700) })
    const comment = renderMutationReport(
      reportRunWith({ typescript: languageResult('typescript', { missed }) }),
      COMMENT_PLACE,
    )
    const shown = entryLines(comment).length

    expect(comment.length).toBeLessThanOrEqual(64_000)
    expect(comment.length).toBeGreaterThan(63_000)
    expect(fileLines(comment)).toHaveLength(3)
    expect(shown).toBeGreaterThan(0)
    expect(comment).toContain(
      `\n\n${300 - shown} more mutants are in the job summary.\n`,
    )
  })

  it('shows each file line when no single mutant fits', () => {
    const missed = manyEntries(3, 3, { replacement: 'x'.repeat(70_000) })
    const comment = renderMutationReport(
      reportRunWith({ typescript: languageResult('typescript', { missed }) }),
      COMMENT_PLACE,
    )

    expect(comment.length).toBeLessThanOrEqual(64_000)
    expect(fileLines(comment)).toEqual([
      `- [\`src/file-0.ts\`](${blob}/src/file-0.ts): 1 mutant on line 1.`,
      `- [\`src/file-1.ts\`](${blob}/src/file-1.ts): 1 mutant on line 2.`,
      `- [\`src/file-2.ts\`](${blob}/src/file-2.ts): 1 mutant on line 3.`,
    ])
    expect(entryLines(comment)).toEqual([])
    expect(comment).toContain('\n\n3 more mutants are in the job summary.\n')
  })

  it('shows the first file lines and counts the rest when the file lines do not fit', () => {
    const missed = manyEntries(1_000, 1_000)
    const comment = renderMutationReport(
      reportRunWith({ typescript: languageResult('typescript', { missed }) }),
      COMMENT_PLACE,
    )
    const files = fileLines(comment)

    expect(comment.length).toBeLessThanOrEqual(64_000)
    expect(files.length).toBeGreaterThan(0)
    expect(files[0]).toBe(
      `- [\`src/file-0.ts\`](${blob}/src/file-0.ts): 1 mutant on line 1.`,
    )
    expect(entryLines(comment)).toEqual([])
    expect(comment).toContain(
      `\n\n${1_000 - files.length} more files and 1000 more mutants are in the job summary.\n`,
    )
  })

  it('stops at the first mutant that does not fit, so that no later kind takes its place', () => {
    const typescript = languageResult('typescript', {
      missed: [
        mutationEntry('src/a.ts', 1),
        mutationEntry('src/a.ts', 2, { replacement: 'x'.repeat(70_000) }),
      ],
      noCoverage: [mutationEntry('src/b.ts', 5)],
    })
    const comment = renderMutationReport(
      reportRunWith({ typescript }),
      COMMENT_PLACE,
    )

    expect(entryLines(comment)).toEqual([
      `  - [Line 1](${blob}/src/a.ts#L1): \`BooleanLiteral\`. Replacement \`false\`.`,
    ])
    expect(
      comment.match(/1 more mutant is in the job summary\./g),
    ).toHaveLength(2)
  })

  it('lists the missed mutants of both languages before the no-coverage mutants', () => {
    const typescript = languageResult('typescript', {
      missed: [mutationEntry('src/a.ts', 1)],
      noCoverage: manyEntries(200, 2, { replacement: 'y'.repeat(700) }),
    })
    const rust = languageResult('rust', {
      missed: [
        mutationEntry('crates/x/src/lib.rs', 41, {
          mutator: 'FnValue',
          replacement: 'None',
        }),
      ],
    })
    const comment = renderMutationReport(
      reportRunWith({ typescript, rust }),
      COMMENT_PLACE,
    )
    const noCoverageShown = entryLines(comment).length - 2

    expect(comment).toContain(
      `  - [Line 41](${blob}/crates/x/src/lib.rs#L41): \`FnValue\`. Replacement \`None\`.`,
    )
    expect(comment).toContain(
      `  - [Line 1](${blob}/src/a.ts#L1): \`BooleanLiteral\`. Replacement \`false\`.`,
    )
    expect(noCoverageShown).toBeGreaterThan(0)
    expect(comment).toContain(
      `\n\n${200 - noCoverageShown} more mutants are in the job summary.\n`,
    )
  })

  it('keeps the job summary under its limit in bytes, and shows more there than in the comment', () => {
    const missed = manyEntries(2_000, 4, { replacement: 'é'.repeat(600) })
    const run = reportRunWith({
      typescript: languageResult('typescript', { missed }),
    })
    const summary = renderMutationReport(run, SUMMARY_PLACE)
    const shown = entryLines(summary).length

    expect(Buffer.byteLength(summary, 'utf8')).toBeLessThanOrEqual(1_000_000)
    expect(Buffer.byteLength(summary, 'utf8')).toBeGreaterThan(990_000)
    expect(shown).toBeGreaterThan(
      entryLines(renderMutationReport(run, COMMENT_PLACE)).length,
    )
    expect(summary).toContain(
      `\n\n${2_000 - shown} more mutants are in the file \`result.json\` of the run artifacts.\n`,
    )
  })
})
