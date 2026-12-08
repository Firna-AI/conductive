import { readdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseCliArguments, optionalNumber, requiredValue } from './cli-args.ts'
import {
  parseUnifiedDiff,
  formatMutationRanges,
  gitDiff,
  readDiffFile,
  type DiffFile,
} from './diff.ts'
import {
  isMutationSource,
  projectDiffPath,
  projectRelativePath,
  repositoryPath,
  rootProject,
  sdkHelperProject,
  type MutationProject,
} from './projects.ts'
import { chooseProjectTests, workerRuntimeFiles } from './test-choice.ts'
import {
  buildLanguageResult,
  combineLanguageResults,
  readStrykerEvents,
  type ParsedMutant,
} from './result.ts'
import { writeMutationRun } from './result-write.ts'
import type { LanguageResult, MutationRun } from './types.ts'
import { EMPTY_COUNTS } from './types.ts'
import { makeStrykerConfig } from './stryker-config.ts'
import { runTimedProcess, type TimedProcessResult } from './timed-process.ts'

interface RunOptions {
  base: string
  head: string
  diffFile?: string
  timeLimitMinutes: number
  outputDirectory: string
  repository?: string
  runUrl?: string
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

function runChild(
  configPath: string,
  project: MutationProject,
  eventsPath: string,
  outputDirectory: string,
  remainingMs: number,
): Promise<TimedProcessResult> {
  const logPath = join(outputDirectory, `stryker-${project.name}.log`)
  return runTimedProcess({
    command: process.execPath,
    arguments: [resolve('tools/mutation-report/stryker-child.ts'), configPath],
    cwd: project.workingDirectory,
    environment: { ...process.env, MUTATION_REPORT_EVENTS: eventsPath },
    logPath,
    remainingMs,
  })
}

function noMutants(
  language: 'typescript',
  durationMs: number,
  message: string,
): LanguageResult {
  return {
    language,
    status: 'stopped-early',
    durationMs,
    total: 0,
    tested: 0,
    counts: { ...EMPTY_COUNTS },
    missed: [],
    noCoverage: [],
    notSeen: [],
    ignoredStatic: 0,
    message,
  }
}

async function runProject(
  project: MutationProject,
  diffFiles: DiffFile[],
  repositoryRoot: string,
  outputDirectory: string,
  deadline: number,
  pluginPath: string,
  runtimeFiles: ReadonlySet<string>,
): Promise<LanguageResult> {
  const started = Date.now()
  const projectFiles = diffFiles
    .filter((file) => {
      const path = projectDiffPath(file.path, project)
      return path !== undefined && isMutationSource(path, project)
    })
    .map((file) => ({
      path: projectRelativePath(join(repositoryRoot, file.path), project),
      changedLines: file.changedLines,
    }))
  if (projectFiles.length === 0) {
    return {
      language: 'typescript',
      status: 'no-changes',
      durationMs: Date.now() - started,
      total: 0,
      tested: 0,
      counts: { ...EMPTY_COUNTS },
      missed: [],
      noCoverage: [],
      notSeen: [],
      ignoredStatic: 0,
    }
  }
  const remainingMs = deadline - Date.now()
  if (remainingMs <= 0)
    return noMutants(
      'typescript',
      Date.now() - started,
      'Time limit reached before this project started.',
    )

  const output = join(outputDirectory, project.name)
  const eventsPath = join(output, 'stryker-events.jsonl')
  const choices = chooseProjectTests(
    project,
    projectFiles.map((file) => file.path),
  )
  const configPath = join(output, `stryker-${project.name}.json`)
  makeStrykerConfig({
    project,
    mutate: formatMutationRanges(projectFiles),
    testFiles: choices.selected,
    pluginPath,
    eventsPath,
    outputDirectory: output,
    remainingMinutes: remainingMs / 60_000,
  })
  const child = await runChild(
    configPath,
    project,
    eventsPath,
    output,
    remainingMs,
  )
  removeStrykerSetupFiles(project.workingDirectory)
  const events = readStrykerEvents(eventsPath)
  const plans = normalizeMutantPaths(events.plans, project, repositoryRoot)
  const tested = normalizeMutantPaths(events.tested, project, repositoryRoot)
  const status = child.timedOut
    ? 'stopped-early'
    : child.code === 0
      ? 'complete'
      : 'failed'
  const message = child.timedOut
    ? 'The mutation run stopped at its time limit.'
    : child.code === 0
      ? undefined
      : `Stryker exited with ${child.code ?? child.signal ?? 'an unknown error'}. ${child.log}`
  return buildLanguageResult(
    'typescript',
    status,
    Date.now() - started,
    plans,
    tested,
    {
      message,
      relatedTestCount: choices.relatedCount,
      selectedTestCount: choices.selected.length,
      notSeenFiles: runtimeFiles,
    },
  )
}

function parseOptions(): RunOptions {
  const arguments_ = parseCliArguments(process.argv.slice(2))
  const outputDirectory = resolve(
    arguments_.values.get('out') ?? '.context/mutation-report/typescript',
  )
  return {
    base: requiredValue(arguments_, 'base'),
    head: arguments_.values.get('head') ?? 'HEAD',
    diffFile: arguments_.values.get('diff-file'),
    timeLimitMinutes: optionalNumber(arguments_, 'time-limit-minutes', 20),
    outputDirectory,
    repository: process.env.GITHUB_REPOSITORY,
    runUrl:
      process.env.GITHUB_SERVER_URL &&
      process.env.GITHUB_REPOSITORY &&
      process.env.GITHUB_RUN_ID
        ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
        : undefined,
  }
}

async function main(options: RunOptions): Promise<void> {
  const repositoryRoot = process.cwd()
  const diffText = options.diffFile
    ? readDiffFile(options.diffFile)
    : gitDiff(options.base, options.head)
  const diffFiles = parseUnifiedDiff(diffText)
  const deadline = Date.now() + options.timeLimitMinutes * 60_000
  const pluginPath = resolve('tools/mutation-report/stryker-reporter.ts')
  const projects = [
    rootProject(repositoryRoot),
    sdkHelperProject(repositoryRoot),
  ]
  const runtimeFiles = workerRuntimeFiles(projects[0])
  const results: LanguageResult[] = []
  for (const project of projects) {
    results.push(
      await runProject(
        project,
        diffFiles,
        repositoryRoot,
        options.outputDirectory,
        deadline,
        pluginPath,
        project.name === 'root' ? runtimeFiles : new Set(),
      ),
    )
  }
  const run: MutationRun = {
    version: 1,
    base: options.base,
    head: options.head,
    repository: options.repository,
    runUrl: options.runUrl,
    typescript: combineLanguageResults(results),
  }
  writeMutationRun(options.outputDirectory, run)
}

try {
  await main(parseOptions())
} catch (error) {
  const options = parseOptions()
  const run: MutationRun = {
    version: 1,
    base: options.base,
    head: options.head,
    repository: options.repository,
    runUrl: options.runUrl,
    typescript: {
      language: 'typescript',
      status: 'failed',
      durationMs: 0,
      total: 0,
      tested: 0,
      counts: { ...EMPTY_COUNTS },
      missed: [],
      noCoverage: [],
      notSeen: [],
      ignoredStatic: 0,
      message: error instanceof Error ? error.message : String(error),
    },
  }
  writeMutationRun(options.outputDirectory, run)
}
