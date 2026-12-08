import { readFileSync } from 'node:fs'
import { parseMutant } from './result.ts'
import {
  COUNT_NAMES,
  emptyCounts,
  isRecord,
  numberValue,
  stringValue,
} from './shared.ts'
import type { LanguageResult, MutationCounts, MutationRun } from './types.ts'

function parseCounts(value: unknown): MutationCounts | undefined {
  if (!isRecord(value)) return undefined
  const counts = emptyCounts()
  for (const name of COUNT_NAMES) {
    const number = numberValue(value[name])
    if (number === undefined) return undefined
    counts[name] = number
  }
  return counts
}

function parseEntryList(value: unknown) {
  return (Array.isArray(value) ? value : []).flatMap((item) => {
    const mutant = parseMutant(item)
    return mutant ? [mutant] : []
  })
}

function parseLanguageResult(value: unknown): LanguageResult | undefined {
  if (!isRecord(value)) return undefined
  const language = value.language
  const status = value.status
  const durationMs = numberValue(value.durationMs)
  const total = numberValue(value.total)
  const tested = numberValue(value.tested)
  const counts = parseCounts(value.counts)
  if (
    (language !== 'typescript' && language !== 'rust') ||
    (status !== 'complete' &&
      status !== 'stopped-early' &&
      status !== 'no-changes' &&
      status !== 'failed') ||
    durationMs === undefined ||
    total === undefined ||
    tested === undefined ||
    counts === undefined
  )
    return undefined
  const relatedTestCount = numberValue(value.relatedTestCount)
  const selectedTestCount = numberValue(value.selectedTestCount)
  const ignoredStatic = numberValue(value.ignoredStatic)
  return {
    language,
    status,
    durationMs,
    total,
    tested,
    counts,
    missed: parseEntryList(value.missed),
    noCoverage: parseEntryList(value.noCoverage),
    notSeen: parseEntryList(value.notSeen),
    ignoredStatic: ignoredStatic ?? 0,
    relatedTestCount,
    selectedTestCount,
    message: stringValue(value.message),
  }
}

function parseMutationRun(value: unknown): MutationRun | undefined {
  if (!isRecord(value) || value.version !== 1) return undefined
  const base = stringValue(value.base)
  const head = stringValue(value.head)
  if (!base || !head) return undefined
  const typescript = parseLanguageResult(value.typescript)
  const rust = parseLanguageResult(value.rust)
  if (value.typescript !== undefined && !typescript) return undefined
  if (value.rust !== undefined && !rust) return undefined
  return {
    version: 1,
    base,
    head,
    repository: stringValue(value.repository),
    runUrl: stringValue(value.runUrl),
    typescript,
    rust,
  }
}

export function readMutationRun(path: string): MutationRun | undefined {
  try {
    const value: unknown = JSON.parse(readFileSync(path, 'utf8'))
    return parseMutationRun(value)
  } catch {
    return undefined
  }
}
