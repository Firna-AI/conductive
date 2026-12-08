import { appendFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { typescriptWarnings } from './annotations.ts'
import { parseCliArguments, requiredValue } from './cli-args.ts'
import { readMutationRun } from './result-read.ts'
import { COMMENT_PLACE, renderMutationReport, SUMMARY_PLACE } from './render.ts'
import { readScopeChanged } from './scope.ts'
import { runIdentity } from './shared.ts'
import type { LanguageResult, MutationLanguage, MutationRun } from './types.ts'

export interface ReportFiles {
  base: string
  head: string
  /** The `result.json` file of each language job. */
  typescriptPath?: string
  rustPath?: string
  environment: NodeJS.ProcessEnv
}

/**
 * The result of one language. A `no-changes` result shows as failed when
 * the scope file beside it says that the job found changed lines: the job
 * then stopped before its run replaced the result.
 */
function languageResult(
  run: MutationRun | undefined,
  path: string,
  language: MutationLanguage,
): LanguageResult | undefined {
  const result = run?.[language]
  if (result?.status === 'no-changes' && readScopeChanged(dirname(path))) {
    return {
      ...result,
      status: 'failed',
      message:
        'The mutation job did not produce a result after it found changed lines.',
    }
  }
  return result
}

/** The run that the report shows, from the result files of both jobs. */
export function reportRun(files: ReportFiles): MutationRun {
  const identity = runIdentity(files.base, files.head, files.environment)
  const { typescriptPath, rustPath } = files
  const typescript = typescriptPath
    ? readMutationRun(typescriptPath)
    : undefined
  const rust = rustPath ? readMutationRun(rustPath) : undefined
  return {
    ...identity,
    repository:
      identity.repository ?? typescript?.repository ?? rust?.repository,
    runUrl: identity.runUrl ?? typescript?.runUrl ?? rust?.runUrl,
    typescript: typescriptPath
      ? languageResult(typescript, typescriptPath, 'typescript')
      : undefined,
    rust: rustPath ? languageResult(rust, rustPath, 'rust') : undefined,
  }
}

/**
 * Reads the result files that the arguments name. Then it appends the
 * report to the summary file, or prints it when there is none. It writes
 * the comment file, and prints the warning annotations.
 */
export function writeMutationReport(
  argv: readonly string[],
  environment: NodeJS.ProcessEnv,
  stdout: { write(text: string): unknown },
): void {
  const arguments_ = parseCliArguments(argv)
  const run = reportRun({
    base: requiredValue(arguments_, 'base'),
    head: requiredValue(arguments_, 'head'),
    typescriptPath: arguments_.values.get('typescript'),
    rustPath: arguments_.values.get('rust'),
    environment,
  })
  const summary = renderMutationReport(run, SUMMARY_PLACE)
  const comment = renderMutationReport(run, COMMENT_PLACE)
  const summaryPath = arguments_.values.get('summary')
  const commentPath = arguments_.values.get('comment-file')
  if (summaryPath) appendFileSync(summaryPath, summary)
  else stdout.write(summary)
  if (commentPath) writeFileSync(commentPath, comment)
  for (const warning of typescriptWarnings(run)) stdout.write(`${warning}\n`)
}

if (import.meta.main) {
  try {
    writeMutationReport(process.argv.slice(2), process.env, process.stdout)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
