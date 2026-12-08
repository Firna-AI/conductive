import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseRunOptions } from './cli-args.ts'
import {
  filterDiffSections,
  gitDiff,
  parseUnifiedDiff,
  readDiffFile,
} from './diff.ts'
import { parseCargoOutputs } from './cargo-result.ts'
import { buildLanguageResult } from './result.ts'
import { writeMutationRun } from './result-write.ts'
import {
  CARGO_MUTANTS,
  emptyLanguageResult,
  exitOutcome,
  failedRun,
  isRustSource,
  runIdentity,
  runWith,
  rustMutationFiles,
  type RunIdentity,
} from './shared.ts'
import { runTimedProcess, type RunProcess } from './timed-process.ts'
import type { MutationRun } from './types.ts'

export interface CargoRunInput {
  identity: RunIdentity
  /** The output of `git diff` for the changed files. */
  diff: string
  timeLimitMinutes: number
  outputDirectory: string
  environment: NodeJS.ProcessEnv
  runProcess: RunProcess
  now: () => number
}

function readUnknown(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return undefined
  }
}

/** Runs cargo-mutants on the changed Rust lines, and writes the result. */
export async function runCargoMutation(
  input: CargoRunInput,
): Promise<MutationRun> {
  const output = input.outputDirectory
  mkdirSync(output, { recursive: true })
  if (rustMutationFiles(parseUnifiedDiff(input.diff)).length === 0) {
    const run = runWith(
      input.identity,
      emptyLanguageResult('rust', 'no-changes'),
    )
    writeMutationRun(output, run)
    return run
  }
  const diffPath = join(output, 'changed-rust.diff')
  writeFileSync(diffPath, filterDiffSections(input.diff, isRustSource))
  const started = input.now()
  const child = await input.runProcess({
    command: 'cargo',
    arguments: [
      'mutants',
      '--in-place',
      '--in-diff',
      diffPath,
      '--workspace',
      '--output',
      output,
    ],
    environment: { ...input.environment, CARGO_INCREMENTAL: '1' },
    logPath: join(output, 'cargo-mutants.log'),
    remainingMs: input.timeLimitMinutes * 60_000,
  })
  const outputs = parseCargoOutputs(
    readUnknown(join(output, 'mutants.out', 'mutants.json')),
    readUnknown(join(output, 'mutants.out', 'outcomes.json')),
  )
  const outcome = exitOutcome(CARGO_MUTANTS, child)
  const run = runWith(
    input.identity,
    buildLanguageResult(
      'rust',
      outcome.status,
      input.now() - started,
      outputs.all,
      outputs.tested,
      { message: outcome.message },
    ),
  )
  writeMutationRun(output, run)
  return run
}

async function main(): Promise<void> {
  const options = parseRunOptions(process.argv.slice(2), 'rust')
  const identity = runIdentity(options.base, options.head, process.env)
  try {
    await runCargoMutation({
      identity,
      diff: options.diffFile
        ? readDiffFile(options.diffFile)
        : gitDiff(options.base, options.head, ['*.rs']),
      timeLimitMinutes: options.timeLimitMinutes,
      outputDirectory: options.outputDirectory,
      environment: process.env,
      runProcess: runTimedProcess,
      now: Date.now,
    })
  } catch (error) {
    writeMutationRun(
      options.outputDirectory,
      failedRun(identity, 'rust', error),
    )
  }
}

if (import.meta.main) await main()
