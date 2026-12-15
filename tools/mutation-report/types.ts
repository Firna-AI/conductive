export type MutationLanguage = 'typescript' | 'rust'

export type MutationRunStatus =
  'complete' | 'stopped-early' | 'no-changes' | 'failed'

export interface MutationCounts {
  caught: number
  timedOut: number
  missed: number
  noCoverage: number
  notSeen: number
  unviable: number
  compileError: number
  runtimeError: number
  ignored: number
  untested: number
}

export interface MutationEntry {
  id: string
  file: string
  line: number
  mutator: string
  replacement: string
  description?: string
  status?: string
}

export interface LanguageResult {
  language: MutationLanguage
  status: MutationRunStatus
  durationMs: number
  total: number
  tested: number
  counts: MutationCounts
  missed: MutationEntry[]
  noCoverage: MutationEntry[]
  notSeen: MutationEntry[]
  ignoredStatic: number
  relatedTestCount?: number
  selectedTestCount?: number
  message?: string
}

export interface MutationRun {
  version: 1
  base: string
  head: string
  repository?: string
  runUrl?: string
  typescript?: LanguageResult
  rust?: LanguageResult
}

export const EMPTY_COUNTS: MutationCounts = {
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
}
