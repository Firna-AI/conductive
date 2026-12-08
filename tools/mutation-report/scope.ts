import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
  defaultOutputDirectory,
  parseCliArguments,
  requiredValue,
} from './cli-args.ts'
import { gitDiff, parseUnifiedDiff, readDiffFile } from './diff.ts'
import { hasMutationLines, isRecord } from './shared.ts'

export interface ScopeFile {
  language: string
  base: string
  head: string
  changed: boolean
}

const SCOPE_FILE = 'scope.json'

export function writeScopeFile(
  outputDirectory: string,
  scope: ScopeFile,
): void {
  mkdirSync(outputDirectory, { recursive: true })
  writeFileSync(
    join(outputDirectory, SCOPE_FILE),
    `${JSON.stringify(scope, null, 2)}\n`,
  )
}

/** Whether the scope file of the folder says that the diff has changed lines. */
export function readScopeChanged(outputDirectory: string): boolean | undefined {
  try {
    const value: unknown = JSON.parse(
      readFileSync(join(outputDirectory, SCOPE_FILE), 'utf8'),
    )
    return isRecord(value) && typeof value.changed === 'boolean'
      ? value.changed
      : undefined
  } catch {
    return undefined
  }
}

function main(): void {
  const arguments_ = parseCliArguments(process.argv.slice(2))
  const language = requiredValue(arguments_, 'language')
  const base = requiredValue(arguments_, 'base')
  const head = arguments_.values.get('head') ?? 'HEAD'
  const outputDirectory = resolve(
    arguments_.values.get('out') ?? defaultOutputDirectory(language),
  )
  const diffFile = arguments_.values.get('diff-file')
  const diff = diffFile ? readDiffFile(diffFile) : gitDiff(base, head)
  const changed = hasMutationLines(
    language === 'rust' ? 'rust' : 'typescript',
    parseUnifiedDiff(diff),
    process.cwd(),
  )
  writeScopeFile(outputDirectory, { language, base, head, changed })
  process.stdout.write(`${changed}\n`)
}

if (import.meta.main) {
  try {
    main()
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
