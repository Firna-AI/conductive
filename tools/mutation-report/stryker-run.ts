import { readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseRunOptions } from './cli-args.ts'
import {
  formatMutationRanges,
  gitDiff,
  parseUnifiedDiff,
  readDiffFile,
  type DiffFile,
} from './diff.ts'
import {
  mutationProjects,
  repositoryPath,
  type MutationProject,
} from './projects.ts'
import {
  buildLanguageResult,
  combineLanguageResults,
  readStrykerEvents,
  type ParsedMutant,
} from './result.ts'
import { writeMutationRun } from './result-write.ts'
import {
  emptyLanguageResult,
  exitOutcome,
  failedRun,
  projectMutationFiles,
  runIdentity,
  runWith,
  STRYKER,
  type RunIdentity,
} from './shared.ts'
import { makeStrykerConfig } from './stryker-config.ts'
import { EVENTS_VARIABLE } from './stryker-reporter.ts'
import { chooseProjectTests, workerRuntimeFiles } from './test-choice.ts'
import { runTimedProcess, type RunProcess } from './timed-process.ts'
import type { LanguageResult, MutationRun } from './types.ts'

const CHILD_PATH = fileURLToPath(new URL('stryker-child.ts', import.meta.url))
const PLUGIN_PATH = fileURLToPath(
  new URL('stryker-reporter.ts', import.meta.url),
)

export interface StrykerRunInput {
  identity: RunIdentity
  /** The output of `git diff` for the changed files. */
  diff: string
  timeLimitMinutes: number
  repositoryRoot: string
  outputDirectory: string
  environment: NodeJS.ProcessEnv
  runProcess: RunProcess
  now: () => number
}

interface ProjectRun {
  input: StrykerRunInput
  files: readonly DiffFile[]
  deadline: number
  runtimeFiles: ReadonlySet<string>
}

function removeStrykerSetupFiles(directory: string): void {
  for (const file of readdirSync(directory)) {
    if (file.startsWith('stryker-setup-') && file.endsWith('.js'))
      rmSync(join(directory, file), { force: true })
  }
}

function normalizeMutantPaths(
  mutants: readonly ParsedMutant[],
  project: MutationProject,
  repositoryRoot: string,
): ParsedMutant[] {
  return mutants.map((mutant) => {
    const path = repositoryPath(mutant.file, project, repositoryRoot)
    return path === mutant.file ? mutant : { ...mutant, file: path }
  })
}

/** Names the project in a text, because the report joins the texts of both. */
function projectText(
  project: MutationProject,
  text: string | undefined,
): string | undefined {
  return text === undefined
    ? undefined
    : `Vitest project ${project.name}: ${text}`
}

async function runProject(
  project: MutationProject,
  run: ProjectRun,
): Promise<LanguageResult> {
  const { input } = run
  const projectFiles = projectMutationFiles(run.files, project)
  if (projectFiles.length === 0) {
    return emptyLanguageResult('typescript', 'no-changes')
  }
  const started = input.now()
  const remainingMs = run.deadline - started
  if (remainingMs <= 0) {
    return emptyLanguageResult(
      'typescript',
      'stopped-early',
      projectText(project, 'Time limit reached before this project started.'),
    )
  }
  const output = join(input.outputDirectory, project.name)
  const eventsPath = join(output, 'stryker-events.jsonl')
  const choices = chooseProjectTests(
    project,
    projectFiles.map((file) => file.path),
  )
  const configPath = makeStrykerConfig({
    project,
    mutate: formatMutationRanges(projectFiles),
    testFiles: choices.selected,
    pluginPath: PLUGIN_PATH,
    eventsPath,
    outputDirectory: output,
    remainingMinutes: remainingMs / 60_000,
  })
  const child = await input.runProcess({
    command: process.execPath,
    arguments: [CHILD_PATH, configPath],
    cwd: project.workingDirectory,
    environment: { ...input.environment, [EVENTS_VARIABLE]: eventsPath },
    logPath: join(output, `stryker-${project.name}.log`),
    remainingMs,
  })
  removeStrykerSetupFiles(project.workingDirectory)
  const events = readStrykerEvents(eventsPath)
  const root = input.repositoryRoot
  const outcome = exitOutcome(STRYKER, child)
  return buildLanguageResult(
    'typescript',
    outcome.status,
    input.now() - started,
    normalizeMutantPaths(events.plans, project, root),
    normalizeMutantPaths(events.tested, project, root),
    {
      message: projectText(project, outcome.message),
      relatedTestCount: choices.relatedCount,
      selectedTestCount: choices.selected.length,
      notSeenFiles: run.runtimeFiles,
    },
  )
}

/**
 * Runs StrykerJS for each Vitest project in turn, with one time limit for
 * both, and writes the TypeScript result.
 */
export async function runStrykerMutation(
  input: StrykerRunInput,
): Promise<MutationRun> {
  const files = parseUnifiedDiff(input.diff)
  const deadline = input.now() + input.timeLimitMinutes * 60_000
  const results: LanguageResult[] = []
  for (const project of mutationProjects(input.repositoryRoot)) {
    const runtimeFiles =
      project.name === 'root' ? workerRuntimeFiles(project) : new Set<string>()
    results.push(
      await runProject(project, { input, files, deadline, runtimeFiles }),
    )
  }
  const run = runWith(input.identity, combineLanguageResults(results))
  writeMutationRun(input.outputDirectory, run)
  return run
}

async function main(): Promise<void> {
  const options = parseRunOptions(process.argv.slice(2), 'typescript')
  const identity = runIdentity(options.base, options.head, process.env)
  try {
    await runStrykerMutation({
      identity,
      diff: options.diffFile
        ? readDiffFile(options.diffFile)
        : gitDiff(options.base, options.head),
      timeLimitMinutes: options.timeLimitMinutes,
      repositoryRoot: process.cwd(),
      outputDirectory: options.outputDirectory,
      environment: process.env,
      runProcess: runTimedProcess,
      now: Date.now,
    })
  } catch (error) {
    writeMutationRun(
      options.outputDirectory,
      failedRun(identity, 'typescript', error),
    )
  }
}

if (import.meta.main) await main()
