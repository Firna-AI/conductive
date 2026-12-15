import type { DiffFile } from './diff.ts'
import {
  isMutationSource,
  mutationProjects,
  projectDiffPath,
  type MutationProject,
} from './projects.ts'
import type { TimedProcessResult } from './timed-process.ts'
import {
  EMPTY_COUNTS,
  type LanguageResult,
  type MutationCounts,
  type MutationLanguage,
  type MutationRun,
  type MutationRunStatus,
} from './types.ts'

// The facts that several scripts of the tool share. Each has its one
// definition here.

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

export function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function isCountName(name: string): name is keyof MutationCounts {
  return Object.hasOwn(EMPTY_COUNTS, name)
}

/** The names of the counts, in the order of `EMPTY_COUNTS`. */
export const COUNT_NAMES: readonly (keyof MutationCounts)[] =
  Object.keys(EMPTY_COUNTS).filter(isCountName)

export function emptyCounts(): MutationCounts {
  return { ...EMPTY_COUNTS }
}

/**
 * A result with no mutant: for a run with no changed lines, a run that
 * failed, or a project that did not start.
 */
export function emptyLanguageResult(
  language: MutationLanguage,
  status: MutationRunStatus,
  message?: string,
): LanguageResult {
  return {
    language,
    status,
    durationMs: 0,
    total: 0,
    tested: 0,
    counts: emptyCounts(),
    missed: [],
    noCoverage: [],
    notSeen: [],
    ignoredStatic: 0,
    message,
  }
}

export type RunIdentity = Pick<
  MutationRun,
  'version' | 'base' | 'head' | 'repository' | 'runUrl'
>

/** The commits of a run, its repository, and the URL of its Actions run. */
export function runIdentity(
  base: string,
  head: string,
  environment: NodeJS.ProcessEnv,
): RunIdentity {
  const server = environment.GITHUB_SERVER_URL
  const repository = environment.GITHUB_REPOSITORY
  const runId = environment.GITHUB_RUN_ID
  return {
    version: 1,
    base,
    head,
    repository,
    runUrl:
      server && repository && runId
        ? `${server}/${repository}/actions/runs/${runId}`
        : undefined,
  }
}

/** A run that holds the result of one language. */
export function runWith(
  identity: RunIdentity,
  result: LanguageResult,
): MutationRun {
  return result.language === 'typescript'
    ? { ...identity, typescript: result }
    : { ...identity, rust: result }
}

/** The result of a run that stopped with an error before its own result. */
export function failedRun(
  identity: RunIdentity,
  language: MutationLanguage,
  error: unknown,
): MutationRun {
  const message = error instanceof Error ? error.message : String(error)
  return runWith(identity, emptyLanguageResult(language, 'failed', message))
}

export interface MutationTool {
  name: string
  /** The exit codes of a run that tested its mutants. */
  completeCodes: readonly number[]
}

export const STRYKER: MutationTool = { name: 'Stryker', completeCodes: [0] }

/**
 * cargo-mutants exits with 2 when the tests miss a mutant, and with 3 when
 * a mutant times out. Both runs tested their mutants.
 */
export const CARGO_MUTANTS: MutationTool = {
  name: 'cargo-mutants',
  completeCodes: [0, 2, 3],
}

export interface RunOutcome {
  status: MutationRunStatus
  message?: string
}

/** The status of a run, from the exit of its tool, and the failure text. */
export function exitOutcome(
  tool: MutationTool,
  child: TimedProcessResult,
): RunOutcome {
  if (child.timedOut) {
    return {
      status: 'stopped-early',
      message: 'The mutation run stopped at its time limit.',
    }
  }
  if (child.code !== null && tool.completeCodes.includes(child.code)) {
    return { status: 'complete' }
  }
  const exit = child.code ?? child.signal ?? 'an unknown error'
  const sentence = `${tool.name} exited with ${exit}.`
  return {
    status: 'failed',
    message: child.log ? `${sentence}\n${child.log}` : sentence,
  }
}

export function isRustSource(path: string): boolean {
  return path.endsWith('.rs')
}

/** The changed files that a Rust run mutates. */
export function rustMutationFiles(files: readonly DiffFile[]): DiffFile[] {
  return files.filter(
    (file) => isRustSource(file.path) && file.changedLines.length > 0,
  )
}

/**
 * The changed files that a run of the project mutates, with their paths
 * from the folder of the project.
 */
export function projectMutationFiles(
  files: readonly DiffFile[],
  project: MutationProject,
): DiffFile[] {
  return files.flatMap((file) => {
    const path = projectDiffPath(file.path, project)
    return path !== undefined &&
      file.changedLines.length > 0 &&
      isMutationSource(path, project)
      ? [{ path, changedLines: file.changedLines }]
      : []
  })
}

/** Whether the diff changes lines that a run of the language mutates. */
export function hasMutationLines(
  language: MutationLanguage,
  files: readonly DiffFile[],
  repositoryRoot: string,
): boolean {
  if (language === 'rust') return rustMutationFiles(files).length > 0
  return mutationProjects(repositoryRoot).some(
    (project) => projectMutationFiles(files, project).length > 0,
  )
}
