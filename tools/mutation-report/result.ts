import { readFileSync } from 'node:fs'
import type {
  LanguageResult,
  MutationCounts,
  MutationEntry,
  MutationLanguage,
  MutationRunStatus,
} from './types.ts'
import { EMPTY_COUNTS } from './types.ts'

export interface ParsedMutant extends MutationEntry {
  static: boolean
}

export interface StrykerEvents {
  plans: ParsedMutant[]
  tested: ParsedMutant[]
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function booleanValue(value: unknown): boolean {
  return value === true
}

function parseLocation(value: unknown): number | undefined {
  if (!isRecord(value) || !isRecord(value.start)) return undefined
  return numberValue(value.start.line)
}

export function parseMutant(value: unknown): ParsedMutant | undefined {
  if (!isRecord(value)) return undefined
  const id = stringValue(value.id)
  const file = stringValue(value.fileName) ?? stringValue(value.file)
  const line = parseLocation(value.location) ?? numberValue(value.line)
  const mutator = stringValue(value.mutatorName) ?? stringValue(value.mutator)
  const replacement = stringValue(value.replacement) ?? ''
  if (!id || !file || line === undefined || !mutator) return undefined
  return {
    id,
    file,
    line,
    mutator,
    replacement,
    description: stringValue(value.description),
    status: stringValue(value.status) ?? stringValue(value.summary),
    static: booleanValue(value.static),
  }
}

function listValue(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function parseStrykerEvents(text: string): StrykerEvents {
  const plans: ParsedMutant[] = []
  const tested = new Map<string, ParsedMutant>()
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let value: unknown
    try {
      value = JSON.parse(line)
    } catch {
      continue
    }
    if (!isRecord(value)) continue
    if (value.type === 'plan') {
      for (const item of listValue(value.mutants)) {
        const mutant = parseMutant(item)
        if (mutant) plans.push(mutant)
      }
    } else if (value.type === 'tested') {
      const mutant = parseMutant(value.mutant)
      if (mutant) tested.set(mutant.id, mutant)
    }
  }
  return { plans, tested: [...tested.values()] }
}

export function readStrykerEvents(path: string): StrykerEvents {
  try {
    return parseStrykerEvents(readFileSync(path, 'utf8'))
  } catch {
    return { plans: [], tested: [] }
  }
}

function emptyCounts(): MutationCounts {
  return { ...EMPTY_COUNTS }
}

export function buildLanguageResult(
  language: MutationLanguage,
  status: MutationRunStatus,
  durationMs: number,
  allMutants: readonly ParsedMutant[],
  testedMutants: readonly ParsedMutant[],
  options: {
    message?: string
    relatedTestCount?: number
    selectedTestCount?: number
    notSeenFiles?: ReadonlySet<string>
  } = {},
): LanguageResult {
  const counts = emptyCounts()
  const testedIds = new Set(testedMutants.map((mutant) => mutant.id))
  const missed: MutationEntry[] = []
  const noCoverage: MutationEntry[] = []
  const notSeen: MutationEntry[] = []
  // With ignoreStatic, StrykerJS ignores a static mutant only when no test
  // reaches it. It still tests a static mutant that a test reaches.
  let ignoredStatic = 0
  const mutants = new Map(allMutants.map((mutant) => [mutant.id, mutant]))
  for (const mutant of testedMutants) mutants.set(mutant.id, mutant)

  for (const mutant of mutants.values()) {
    const statusName = mutant.status?.toLowerCase()
    if (
      language === 'typescript' &&
      options.notSeenFiles?.has(mutant.file) &&
      (statusName === 'survived' || statusName === 'nocoverage')
    ) {
      notSeen.push(mutant)
      counts.notSeen += 1
      continue
    }
    switch (statusName) {
      case 'killed':
      case 'caughtmutant':
        counts.caught += 1
        break
      case 'timeout':
        counts.timedOut += 1
        break
      case 'survived':
      case 'missedmutant':
        counts.missed += 1
        missed.push(mutant)
        break
      case 'nocoverage':
        counts.noCoverage += 1
        noCoverage.push(mutant)
        break
      case 'unviable':
        counts.unviable += 1
        break
      case 'compileerror':
        counts.compileError += 1
        break
      case 'runtimeerror':
        counts.runtimeError += 1
        break
      case 'ignored':
        counts.ignored += 1
        if (mutant.static) ignoredStatic += 1
        break
      default:
        break
    }
  }
  counts.untested = Math.max(0, allMutants.length - testedIds.size)
  return {
    language,
    status,
    durationMs,
    total: allMutants.length,
    tested: testedIds.size,
    counts,
    missed,
    noCoverage,
    notSeen,
    ignoredStatic,
    relatedTestCount: options.relatedTestCount,
    selectedTestCount: options.selectedTestCount,
    message: options.message,
  }
}

export function combineLanguageResults(
  results: readonly LanguageResult[],
): LanguageResult {
  const first = results[0]
  if (!first) {
    return {
      language: 'typescript',
      status: 'no-changes',
      durationMs: 0,
      total: 0,
      tested: 0,
      counts: emptyCounts(),
      missed: [],
      noCoverage: [],
      notSeen: [],
      ignoredStatic: 0,
    }
  }
  const counts = emptyCounts()
  const countFields: (keyof MutationCounts)[] = [
    'caught',
    'timedOut',
    'missed',
    'noCoverage',
    'notSeen',
    'unviable',
    'compileError',
    'runtimeError',
    'ignored',
    'untested',
  ]
  for (const result of results) {
    for (const field of countFields) {
      counts[field] += result.counts[field]
    }
  }
  const status = results.some((result) => result.status === 'failed')
    ? 'failed'
    : results.some((result) => result.status === 'stopped-early')
      ? 'stopped-early'
      : results.every((result) => result.status === 'no-changes')
        ? 'no-changes'
        : 'complete'
  const messages = results
    .map((result) => result.message)
    .filter((message): message is string => Boolean(message))
  return {
    language: first.language,
    status,
    durationMs: results.reduce((total, result) => total + result.durationMs, 0),
    total: results.reduce((total, result) => total + result.total, 0),
    tested: results.reduce((total, result) => total + result.tested, 0),
    counts,
    missed: results.flatMap((result) => result.missed),
    noCoverage: results.flatMap((result) => result.noCoverage),
    notSeen: results.flatMap((result) => result.notSeen),
    ignoredStatic: results.reduce(
      (total, result) => total + result.ignoredStatic,
      0,
    ),
    relatedTestCount: results.reduce(
      (total, result) => total + (result.relatedTestCount ?? 0),
      0,
    ),
    selectedTestCount: results.reduce(
      (total, result) => total + (result.selectedTestCount ?? 0),
      0,
    ),
    message: messages.length > 0 ? messages.join(' ') : undefined,
  }
}
