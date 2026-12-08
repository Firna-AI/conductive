import { describe, expect, it } from 'vitest'
import { renderComment, renderMutationReport } from './render.ts'
import type { MutationRun } from './types.ts'

const baseRun: MutationRun = {
  version: 1,
  base: 'base-commit',
  head: 'head-commit',
  repository: 'conductive/conductive',
  runUrl: 'https://github.com/conductive/conductive/actions/runs/42',
  typescript: {
    language: 'typescript',
    status: 'stopped-early',
    durationMs: 120_000,
    total: 8,
    tested: 5,
    counts: {
      caught: 2,
      timedOut: 1,
      missed: 2,
      noCoverage: 1,
      notSeen: 1,
      unviable: 1,
      compileError: 0,
      runtimeError: 0,
      ignored: 0,
      untested: 3,
    },
    missed: [
      {
        id: 'm1',
        file: 'src/example.ts',
        line: 12,
        mutator: 'BooleanLiteral',
        replacement: 'false',
      },
      {
        id: 'm2',
        file: 'src/example.ts',
        line: 13,
        mutator: 'EqualityOperator',
        replacement: '!==',
      },
    ],
    noCoverage: [
      {
        id: 'm3',
        file: 'worker/example.ts',
        line: 8,
        mutator: 'ConditionalExpression',
        replacement: 'true',
      },
    ],
    notSeen: [
      {
        id: 'm4',
        file: 'worker/runtime.ts',
        line: 19,
        mutator: 'BooleanLiteral',
        replacement: 'false',
      },
    ],
    ignoredStatic: 1,
    relatedTestCount: 215,
    selectedTestCount: 40,
  },
  rust: {
    language: 'rust',
    status: 'no-changes',
    durationMs: 0,
    total: 0,
    tested: 0,
    counts: {
      caught: 0,
      timedOut: 0,
      missed: 0,
      noCoverage: 0,
      notSeen: 0,
      unviable: 0,
      compileError: 0,
      runtimeError: 0,
      ignored: 0,
      untested: 0,
    },
    missed: [],
    noCoverage: [],
    notSeen: [],
    ignoredStatic: 0,
  },
}

if (!baseRun.typescript || !baseRun.rust)
  throw new Error('Fixture is incomplete')
const typescriptResult = baseRun.typescript

describe('mutation report renderer', () => {
  it('renders scores, stopped state, test choice, and linked missed lines', () => {
    const report = renderMutationReport(baseRun)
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
      '[src/example.ts:12](https://github.com/conductive/conductive/blob/head-commit/src/example.ts#L12)',
    )
    expect(report).toContain('No-coverage mutants')
    expect(report).toContain(
      'Not seen: code in the Worker bundles that Miniflare tests run',
    )
    expect(report).toContain('Such a test can still catch these mutants.')
  })

  it('caps the comment list and reports the remaining entries', () => {
    const run: MutationRun = {
      ...baseRun,
      typescript: {
        ...typescriptResult,
        status: 'complete',
        total: 120,
        counts: { ...typescriptResult.counts, missed: 120, untested: 0 },
        missed: Array.from({ length: 120 }, (_, index) => ({
          id: `m-${index}`,
          file: 'src/example.ts',
          line: index + 1,
          mutator: 'BooleanLiteral',
          replacement: 'false',
        })),
      },
    }
    const comment = renderComment(run)
    expect(comment).toContain('20 more in the job summary.')
    expect(comment.length).toBeLessThanOrEqual(64_000)
  })

  it('drops the lists from a comment that the list cap leaves too long', () => {
    const replacement = 'x'.repeat(700)
    const run: MutationRun = {
      ...baseRun,
      typescript: {
        ...typescriptResult,
        status: 'complete',
        total: 120,
        counts: { ...typescriptResult.counts, missed: 120, untested: 0 },
        missed: Array.from({ length: 120 }, (_, index) => ({
          id: `m-${index}`,
          file: 'src/example.ts',
          line: index + 1,
          mutator: 'StringLiteral',
          replacement,
        })),
      },
    }
    const comment = renderComment(run)
    expect(comment.length).toBeLessThanOrEqual(64_000)
    expect(comment).toContain('- 120 more in the job summary.')
    expect(comment).not.toContain('src/example.ts:1]')
  })

  it('renders no-change and failed states', () => {
    const report = renderMutationReport({
      ...baseRun,
      typescript: {
        ...typescriptResult,
        status: 'no-changes',
        relatedTestCount: undefined,
        selectedTestCount: undefined,
      },
      rust: {
        ...baseRun.rust!,
        status: 'failed',
        message: 'cargo-mutants failed to start.',
      },
    })
    expect(report).toContain('Status: no changed lines for this language.')
    expect(report).toContain('Status: failed. cargo-mutants failed to start.')
  })
})
