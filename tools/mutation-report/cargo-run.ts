import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseCliArguments, optionalNumber, requiredValue } from './cli-args.ts'
import {
  filterDiffSections,
  gitDiff,
  parseUnifiedDiff,
  readDiffFile,
} from './diff.ts'
import { buildLanguageResult } from './result.ts'
import { writeMutationRun } from './result-write.ts'
import { parseCargoOutputs } from './cargo-result.ts'
import type { MutationRun } from './types.ts'
import { EMPTY_COUNTS } from './types.ts'
import { runTimedProcess } from './timed-process.ts'

interface CargoOptions {
  base: string
  head: string
  diffFile?: string
  timeLimitMinutes: number
  outputDirectory: string
  repository?: string
  runUrl?: string
}

function readUnknown(path: string): unknown | undefined {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return undefined
  }
}

function runCargoChild(
  diffPath: string,
  outputDirectory: string,
  remainingMs: number,
) {
  const logPath = join(outputDirectory, 'cargo-mutants.log')
  return runTimedProcess({
    command: 'cargo',
    arguments: [
      'mutants',
      '--in-place',
      '--in-diff',
      diffPath,
      '--workspace',
      '--output',
      outputDirectory,
    ],
    environment: { ...process.env, CARGO_INCREMENTAL: '1' },
    logPath,
    remainingMs,
  })
}

function parseOptions(): CargoOptions {
  const arguments_ = parseCliArguments(process.argv.slice(2))
  return {
    base: requiredValue(arguments_, 'base'),
    head: arguments_.values.get('head') ?? 'HEAD',
    diffFile: arguments_.values.get('diff-file'),
    timeLimitMinutes: optionalNumber(arguments_, 'time-limit-minutes', 20),
    outputDirectory: resolve(
      arguments_.values.get('out') ?? '.context/mutation-report/rust',
    ),
    repository: process.env.GITHUB_REPOSITORY,
    runUrl:
      process.env.GITHUB_SERVER_URL &&
      process.env.GITHUB_REPOSITORY &&
      process.env.GITHUB_RUN_ID
        ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
        : undefined,
  }
}

function noChanges(options: CargoOptions): MutationRun {
  return {
    version: 1,
    base: options.base,
    head: options.head,
    repository: options.repository,
    runUrl: options.runUrl,
    rust: {
      language: 'rust',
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
}

async function main(options: CargoOptions): Promise<void> {
  const diff = options.diffFile
    ? readDiffFile(options.diffFile)
    : gitDiff(options.base, options.head, ['*.rs'])
  const parsed = parseUnifiedDiff(diff)
  const rustChanged = parsed.some(
    (file) => file.path.endsWith('.rs') && file.changedLines.length > 0,
  )
  mkdirSync(options.outputDirectory, { recursive: true })
  if (!rustChanged) {
    writeMutationRun(options.outputDirectory, noChanges(options))
    return
  }
  const rustDiff = filterDiffSections(diff, (path) => path.endsWith('.rs'))
  const diffPath = join(options.outputDirectory, 'changed-rust.diff')
  writeFileSync(diffPath, rustDiff)
  const started = Date.now()
  const child = await runCargoChild(
    diffPath,
    options.outputDirectory,
    options.timeLimitMinutes * 60_000,
  )
  const mutantsPath = join(
    options.outputDirectory,
    'mutants.out',
    'mutants.json',
  )
  const outcomesPath = join(
    options.outputDirectory,
    'mutants.out',
    'outcomes.json',
  )
  const outputs = parseCargoOutputs(
    readUnknown(mutantsPath),
    readUnknown(outcomesPath),
  )
  const status = child.timedOut
    ? 'stopped-early'
    : child.code === 0 || child.code === 2 || child.code === 3
      ? 'complete'
      : 'failed'
  const message = child.timedOut
    ? 'The mutation run stopped at its time limit.'
    : status === 'failed'
      ? `cargo-mutants exited with ${child.code ?? child.signal ?? 'an unknown error'}. ${child.log}`
      : undefined
  const result: MutationRun = {
    version: 1,
    base: options.base,
    head: options.head,
    repository: options.repository,
    runUrl: options.runUrl,
    rust: buildLanguageResult(
      'rust',
      status,
      Date.now() - started,
      outputs.all,
      outputs.tested,
      { message },
    ),
  }
  writeMutationRun(options.outputDirectory, result)
}

try {
  await main(parseOptions())
} catch (error) {
  const options = parseOptions()
  const failed: MutationRun = {
    version: 1,
    base: options.base,
    head: options.head,
    repository: options.repository,
    runUrl: options.runUrl,
    rust: {
      language: 'rust',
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
  writeMutationRun(options.outputDirectory, failed)
}
