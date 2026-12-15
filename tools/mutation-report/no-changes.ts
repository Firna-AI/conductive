import { resolve } from 'node:path'
import {
  defaultOutputDirectory,
  parseCliArguments,
  requiredValue,
} from './cli-args.ts'
import { writeMutationRun } from './result-write.ts'
import { emptyLanguageResult, runIdentity, runWith } from './shared.ts'
import type { MutationLanguage } from './types.ts'

function main(): void {
  const arguments_ = parseCliArguments(process.argv.slice(2))
  const languageValue = requiredValue(arguments_, 'language')
  if (languageValue !== 'typescript' && languageValue !== 'rust')
    throw new Error('Invalid language')
  const language: MutationLanguage = languageValue
  const base = requiredValue(arguments_, 'base')
  const head = arguments_.values.get('head') ?? 'HEAD'
  const outputDirectory = resolve(
    arguments_.values.get('out') ?? defaultOutputDirectory(language),
  )
  writeMutationRun(
    outputDirectory,
    runWith(
      runIdentity(base, head, process.env),
      emptyLanguageResult(language, 'no-changes'),
    ),
  )
}

if (import.meta.main) {
  try {
    main()
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
