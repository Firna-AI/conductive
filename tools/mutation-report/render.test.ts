import { describe, expect, it } from 'vitest'
import { renderMutationReport, SUMMARY_PLACE } from './render.ts'
import {
  languageResult,
  mutationEntry,
  reportRunWith,
} from './test-support/report-runs.ts'
import { EMPTY_COUNTS, type LanguageResult } from './types.ts'

const stopped = languageResult('typescript', {
  status: 'stopped-early',
  durationMs: 120_000,
  total: 8,
  tested: 5,
  counts: {
    ...EMPTY_COUNTS,
    caught: 2,
    timedOut: 1,
    missed: 2,
    noCoverage: 1,
    notSeen: 1,
    unviable: 1,
    untested: 3,
  },
  missed: [
    mutationEntry('src/example.ts', 13, {
      mutator: 'EqualityOperator',
      replacement: '!==',
    }),
    mutationEntry('src/example.ts', 12),
  ],
  noCoverage: [mutationEntry('worker/example.ts', 8)],
  notSeen: [mutationEntry('worker/runtime.ts', 19)],
  ignoredStatic: 1,
  relatedTestCount: 215,
  selectedTestCount: 40,
})

function render(typescript: LanguageResult, rust?: LanguageResult): string {
  return renderMutationReport(
    reportRunWith({ typescript, rust }),
    SUMMARY_PLACE,
  )
}

describe('mutation report renderer', () => {
  it('renders scores, the stopped state, the test choice, and linked files and lines', () => {
    const report = render(
      stopped,
      languageResult('rust', { status: 'no-changes' }),
    )
    const file =
      'https://github.com/conductive/conductive/blob/head-commit/src/example.ts'
    expect(report).toContain(
      'Status: stopped early after testing 5 mutants. 3 mutants remain untested.',
    )
    expect(report).toContain('Score: 50% (3 caught or timed out / 6 scored).')
    expect(report).toContain(
      'Covered-code score: 60% (3 caught or timed out / 5 scored).',
    )
    expect(report).toContain(
      'Test choice: 40 nearest of 215 related test files.',
    )
    expect(report).toContain(
      [
        `- [\`src/example.ts\`](${file}): 2 mutants on lines 12-13.`,
        `  - [Line 12](${file}#L12): \`BooleanLiteral\`. Replacement \`false\`.`,
        `  - [Line 13](${file}#L13): \`EqualityOperator\`. Replacement \`!==\`.`,
      ].join('\n'),
    )
    expect(report).toContain(
      'Not seen: code in the Worker bundles that Miniflare tests run',
    )
    expect(report).toContain('Such a test can still catch these mutants.')
    expect(report).toContain('Status: no changed lines for this language.')
  })

  it('gives the lines of each file as ranges', () => {
    const missed = [12, 40, 13, 14, 40].map((line) =>
      mutationEntry('src/a.ts', line),
    )
    const report = render({ ...stopped, missed })
    expect(report).toContain('`src/a.ts`')
    expect(report).toContain('): 5 mutants on lines 12-14, 40.')
    expect(
      render({ ...stopped, missed: [mutationEntry('src/a.ts', 7)] }),
    ).toContain('): 1 mutant on line 7.')
  })

  it('gives each count of the run under its own name', () => {
    const counts = {
      caught: 7,
      timedOut: 1,
      missed: 2,
      noCoverage: 3,
      notSeen: 4,
      unviable: 5,
      compileError: 6,
      runtimeError: 8,
      ignored: 9,
      untested: 10,
    }
    const report = render({ ...stopped, total: 70, counts, ignoredStatic: 11 })
    expect(report).toContain(
      'Mutants: 70. Caught 7. Timed out 1. Missed 2. No coverage 3. Not seen 4. Untested 10. Unviable 5. Compile-error 6. Runtime-error 8. Ignored 9. Ignored static 11.',
    )
  })

  it('gives no score when no mutant counts', () => {
    const counts = { ...EMPTY_COUNTS, unviable: 2 }
    const report = render({ ...stopped, status: 'complete', counts })
    expect(report).toContain('Score: none (0 caught or timed out / 0 scored).')
    expect(report).toContain(
      'Covered-code score: none (0 caught or timed out / 0 scored).',
    )
  })

  it('gives the duration of a complete run in minutes', () => {
    const report = render({
      ...stopped,
      status: 'complete',
      durationMs: 150_000,
    })
    expect(report).toContain('Status: complete in 2.5 minutes.')
  })

  it('shows a failure text in a fenced block without escape codes', () => {
    const message =
      'Stryker exited with 1.\n\u001b[31mError\u001b[39m: `@octocat` <b> #12'
    const report = render(
      languageResult('typescript', { status: 'failed', message }),
    )
    expect(report).toContain(
      'Status: failed.\n\n```text\nStryker exited with 1.\nError: `@octocat` <b> #12\n```',
    )
  })

  it('shows a replacement that holds backticks in a longer code span', () => {
    const missed = [mutationEntry('src/a.ts', 3, { replacement: 'a `b` c' })]
    expect(render({ ...stopped, missed })).toContain(
      ': `BooleanLiteral`. Replacement ``a `b` c``.',
    )
  })

  it('shows the description of a Rust mutant in a code span, with no replacement part', () => {
    const description =
      'replace <impl EventEmitter for FilteredEmitter>::changes_delta_generation -> Option<u64> with None'
    const missed = [
      mutationEntry('crates/x/src/service.rs', 100, {
        mutator: 'FnValue',
        replacement: 'None',
        description,
      }),
    ]
    const report = render(stopped, languageResult('rust', { missed }))
    expect(report).toContain(`#L100): \`${description}\`.\n`)
    expect(report).not.toContain('Replacement `None`')
  })

  it('shows no empty replacement for a mutant that deletes code', () => {
    const missed = [
      mutationEntry('crates/x/src/state.rs', 60, {
        mutator: 'MatchArm',
        replacement: '',
      }),
    ]
    const report = render(stopped, languageResult('rust', { missed }))
    expect(report).toContain('#L60): `MatchArm`. No replacement text.')
    expect(report).not.toContain('Replacement ``')
  })
})
