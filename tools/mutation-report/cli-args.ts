import { resolve } from 'node:path'
import type { MutationLanguage } from './types.ts'

export interface CliArguments {
  values: ReadonlyMap<string, string>
}

export function parseCliArguments(argv: readonly string[]): CliArguments {
  const values = new Map<string, string>()
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (!argument.startsWith('--')) continue
    const next = argv[index + 1]
    if (next && !next.startsWith('--')) {
      values.set(argument.slice(2), next)
      index += 1
    }
  }
  return { values }
}

export function requiredValue(arguments_: CliArguments, name: string): string {
  const value = arguments_.values.get(name)
  if (!value) throw new Error(`Missing --${name}`)
  return value
}

function optionalNumber(
  arguments_: CliArguments,
  name: string,
  fallback: number,
): number {
  const value = arguments_.values.get(name)
  if (value === undefined) return fallback
  const number = Number(value)
  if (!Number.isFinite(number) || number <= 0)
    throw new Error(`Invalid --${name}`)
  return number
}

/** The output folder of a language when no `--out` names one. */
export function defaultOutputDirectory(language: string): string {
  return `.context/mutation-report/${language}`
}

/** The options of `stryker-run.ts` and `cargo-run.ts`. */
export interface RunOptions {
  base: string
  head: string
  diffFile?: string
  timeLimitMinutes: number
  outputDirectory: string
}

export function parseRunOptions(
  argv: readonly string[],
  language: MutationLanguage,
): RunOptions {
  const arguments_ = parseCliArguments(argv)
  return {
    base: requiredValue(arguments_, 'base'),
    head: arguments_.values.get('head') ?? 'HEAD',
    diffFile: arguments_.values.get('diff-file'),
    timeLimitMinutes: optionalNumber(arguments_, 'time-limit-minutes', 20),
    outputDirectory: resolve(
      arguments_.values.get('out') ?? defaultOutputDirectory(language),
    ),
  }
}
