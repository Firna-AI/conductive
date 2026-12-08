import { emptyLanguageResult } from '../shared.ts'
import type {
  LanguageResult,
  MutationEntry,
  MutationLanguage,
  MutationRun,
} from '../types.ts'

export function mutationEntry(
  file: string,
  line: number,
  fields: Partial<MutationEntry> = {},
): MutationEntry {
  return {
    id: `${file}:${line}`,
    file,
    line,
    mutator: 'BooleanLiteral',
    replacement: 'false',
    ...fields,
  }
}

/** Entries on lines 1 to `count`, spread in turn over `files` files. */
export function manyEntries(
  count: number,
  files: number,
  fields: Partial<MutationEntry> = {},
): MutationEntry[] {
  return Array.from({ length: count }, (_, index) =>
    mutationEntry(`src/file-${index % files}.ts`, index + 1, fields),
  )
}

export function languageResult(
  language: MutationLanguage,
  fields: Partial<LanguageResult> = {},
): LanguageResult {
  return { ...emptyLanguageResult(language, 'complete'), ...fields }
}

export function reportRunWith(fields: Partial<MutationRun> = {}): MutationRun {
  return {
    version: 1,
    base: 'base-commit',
    head: 'head-commit',
    repository: 'conductive/conductive',
    runUrl: 'https://github.com/conductive/conductive/actions/runs/42',
    ...fields,
  }
}
