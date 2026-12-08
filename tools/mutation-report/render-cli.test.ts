import { readFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { reportRun, writeMutationReport } from './render-cli.ts'
import { resultPath, writeMutationRun } from './result-write.ts'
import { writeScopeFile } from './scope.ts'
import { emptyLanguageResult, runIdentity, runWith } from './shared.ts'
import {
  languageResult,
  manyEntries,
  mutationEntry,
} from './test-support/report-runs.ts'
import type { LanguageResult } from './types.ts'

const base = 'base-commit'
const head = 'head-commit'

let root = ''

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mutation-render-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

/**
 * Writes the output of one language job and gives the path of its result.
 * A job that skipped the scope step has no scope file.
 */
function writeJobOutput(
  folder: string,
  result: LanguageResult,
  changed?: boolean,
): string {
  if (changed !== undefined) {
    writeScopeFile(folder, { language: result.language, base, head, changed })
  }
  return writeMutationRun(folder, runWith(runIdentity(base, head, {}), result))
}

/** Runs the report job, and gives what it printed. */
function writeReport(options: readonly string[]): string {
  const printed: string[] = []
  writeMutationReport(
    ['--base', base, '--head', head, ...options],
    {},
    { write: (text: string) => printed.push(text) },
  )
  return printed.join('')
}

describe('report of the two language jobs', () => {
  it('shows a language as failed when its job found changed lines but kept the no-changes result', () => {
    const run = reportRun({
      base,
      head,
      typescriptPath: writeJobOutput(
        join(root, 'ts'),
        emptyLanguageResult('typescript', 'no-changes'),
        true,
      ),
      rustPath: writeJobOutput(
        join(root, 'rust'),
        emptyLanguageResult('rust', 'no-changes'),
        false,
      ),
      environment: {},
    })

    expect(run.typescript?.status).toBe('failed')
    expect(run.typescript?.message).toBe(
      'The mutation job did not produce a result after it found changed lines.',
    )
    expect(run.rust?.status).toBe('no-changes')
  })

  it('keeps a finished result with changed lines, and a no-changes result with no scope file', () => {
    const run = reportRun({
      base,
      head,
      typescriptPath: writeJobOutput(
        join(root, 'ts'),
        languageResult('typescript', { status: 'complete' }),
        true,
      ),
      rustPath: writeJobOutput(
        join(root, 'rust'),
        emptyLanguageResult('rust', 'no-changes'),
      ),
      environment: {},
    })

    expect(run.typescript?.status).toBe('complete')
    expect(run.typescript?.message).toBeUndefined()
    expect(run.rust?.status).toBe('no-changes')
  })
})

describe('outputs of the report job', () => {
  it('writes a comment within its budget that points to the job summary, and the larger report to the summary', () => {
    const missed = manyEntries(300, 3, { replacement: 'x'.repeat(700) })
    const summaryPath = join(root, 'summary.md')
    const commentPath = join(root, 'comment.md')

    const printed = writeReport([
      '--typescript',
      writeJobOutput(
        join(root, 'ts'),
        languageResult('typescript', { missed }),
        true,
      ),
      '--summary',
      summaryPath,
      '--comment-file',
      commentPath,
    ])

    const comment = readFileSync(commentPath, 'utf8')
    const summary = readFileSync(summaryPath, 'utf8')
    expect(comment.length).toBeLessThanOrEqual(64_000)
    expect(comment).toMatch(/\d+ more mutants are in the job summary\.\n/)
    expect(summary.length).toBeGreaterThan(64_000)
    expect(summary).not.toContain('more mutants are')
    expect(printed).not.toContain('# Mutation report')
  })

  it('prints the report, then a warning for each missed TypeScript mutant, when it has no summary file', () => {
    const printed = writeReport([
      '--typescript',
      writeJobOutput(
        join(root, 'ts'),
        languageResult('typescript', {
          missed: [mutationEntry('src/a.ts', 3)],
        }),
        true,
      ),
    ])

    expect(printed).toMatch(/^<!-- mutation-report -->\n\n# Mutation report\n/)
    expect(printed).toContain('\n#### Missed mutants: 1 in 1 file\n')
    expect(printed).toMatch(
      /\n::warning file=src\/a\.ts,line=3::Missed mutation BooleanLiteral\n$/,
    )
  })

  it('shows a language as failed when its result file is missing', () => {
    const printed = writeReport([
      '--typescript',
      resultPath(join(root, 'ts')),
      '--rust',
      writeJobOutput(
        join(root, 'rust'),
        emptyLanguageResult('rust', 'no-changes'),
        false,
      ),
    ])

    expect(printed).toContain(
      '## TypeScript\n\nStatus: failed. No mutation result was produced.\n',
    )
    expect(printed).toContain(
      '## Rust\n\nStatus: no changed lines for this language.\n',
    )
  })
})
