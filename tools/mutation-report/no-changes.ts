import { resolve } from 'node:path'
import { parseCliArguments, requiredValue } from './cli-args.ts'
import { writeMutationRun } from './result-write.ts'
import type { MutationLanguage, MutationRun } from './types.ts'
import { EMPTY_COUNTS } from './types.ts'

function main(): void {
  const arguments_ = parseCliArguments(process.argv.slice(2))
  const languageValue = requiredValue(arguments_, 'language')
  if (languageValue !== 'typescript' && languageValue !== 'rust')
    throw new Error('Invalid language')
  const language: MutationLanguage = languageValue
  const base = requiredValue(arguments_, 'base')
  const head = arguments_.values.get('head') ?? 'HEAD'
  const outputDirectory = resolve(
    arguments_.values.get('out') ?? `.context/mutation-report/${language}`,
  )
  const result: MutationRun = {
    version: 1,
    base,
    head,
    repository: process.env.GITHUB_REPOSITORY,
    runUrl:
      process.env.GITHUB_SERVER_URL &&
      process.env.GITHUB_REPOSITORY &&
      process.env.GITHUB_RUN_ID
        ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
        : undefined,
    [language]: {
      language,
      status: 'no-changes',
      durationMs: 0,
      total: 0,
      tested: 0,
      counts: { ...EMPTY_COUNTS },
      missed: [],
      noCoverage: [],
      notSeen: [],
      ignoredStatic: 0,
    },
  }
  writeMutationRun(outputDirectory, result)
}

try {
  main()
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
