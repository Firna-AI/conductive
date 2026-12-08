import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseCliArguments, requiredValue } from './cli-args.ts'
import { isRecord } from './result.ts'
import { readMutationRun } from './result-read.ts'
import {
  renderComment,
  renderMutationReport,
  typescriptWarnings,
} from './render.ts'
import type { LanguageResult, MutationRun } from './types.ts'

function scopeChanged(path: string): boolean | undefined {
  try {
    const value: unknown = JSON.parse(readFileSync(path, 'utf8'))
    return isRecord(value) && typeof value.changed === 'boolean'
      ? value.changed
      : undefined
  } catch {
    return undefined
  }
}

function loadResult(
  path: string | undefined,
  language: 'typescript' | 'rust',
): LanguageResult | undefined {
  if (!path) return undefined
  const run = readMutationRun(path)
  const result = run?.[language]
  const scopePath = resolve(path, '..', 'scope.json')
  if (result?.status === 'no-changes' && scopeChanged(scopePath) === true) {
    return {
      ...result,
      status: 'failed',
      message:
        'The mutation job did not produce a result after it found changed lines.',
    }
  }
  return result
}

function main(): void {
  const arguments_ = parseCliArguments(process.argv.slice(2))
  const base = requiredValue(arguments_, 'base')
  const head = requiredValue(arguments_, 'head')
  const typescriptPath = arguments_.values.get('typescript')
  const rustPath = arguments_.values.get('rust')
  const firstRun = typescriptPath ? readMutationRun(typescriptPath) : undefined
  const secondRun = rustPath ? readMutationRun(rustPath) : undefined
  const run: MutationRun = {
    version: 1,
    base,
    head,
    repository:
      process.env.GITHUB_REPOSITORY ??
      firstRun?.repository ??
      secondRun?.repository,
    runUrl:
      process.env.GITHUB_SERVER_URL &&
      process.env.GITHUB_REPOSITORY &&
      process.env.GITHUB_RUN_ID
        ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
        : (firstRun?.runUrl ?? secondRun?.runUrl),
    typescript: loadResult(typescriptPath, 'typescript'),
    rust: loadResult(rustPath, 'rust'),
  }
  const summary = renderMutationReport(run)
  const comment = renderComment(run)
  const summaryPath = arguments_.values.get('summary')
  const commentPath = arguments_.values.get('comment-file')
  if (summaryPath) appendFileSync(summaryPath, summary)
  else process.stdout.write(summary)
  if (commentPath) writeFileSync(commentPath, comment)
  for (const warning of typescriptWarnings(run)) console.log(warning)
}

try {
  main()
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
