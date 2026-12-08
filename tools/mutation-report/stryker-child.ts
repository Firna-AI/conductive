import { readFileSync } from 'node:fs'
import { Stryker } from '@stryker-mutator/core'
import type { PartialStrykerOptions } from '@stryker-mutator/api/core'
import { isRecord } from './result.ts'

function stringList(value: unknown): string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
    ? value
    : []
}

function parseConfig(value: unknown): PartialStrykerOptions {
  if (!isRecord(value)) throw new Error('Stryker config is not an object')
  const mutate = stringList(value.mutate)
  const plugins = stringList(value.plugins)
  const reporters = stringList(value.reporters)
  const testFiles = stringList(value.testFiles)
  const vitest = isRecord(value.vitest) ? value.vitest : {}
  if (mutate.length === 0 || plugins.length === 0 || reporters.length === 0) {
    throw new Error('Stryker config has empty required lists')
  }
  return {
    testRunner: 'vitest',
    vitest: {
      configFile:
        typeof vitest.configFile === 'string'
          ? vitest.configFile
          : 'vitest.config.ts',
      related: vitest.related === true,
      pool: 'forks',
    },
    plugins,
    reporters,
    mutate,
    testFiles,
    coverageAnalysis: 'perTest',
    inPlace: true,
    ignoreStatic: true,
    tempDirName:
      typeof value.tempDirName === 'string'
        ? value.tempDirName
        : '.context/mutation-report/stryker-tmp',
    jsonReporter: {
      fileName:
        isRecord(value.jsonReporter) &&
        typeof value.jsonReporter.fileName === 'string'
          ? value.jsonReporter.fileName
          : '.context/mutation-report/stryker-report.json',
    },
    dryRunTimeoutMinutes:
      typeof value.dryRunTimeoutMinutes === 'number'
        ? value.dryRunTimeoutMinutes
        : 1,
    cleanTempDir: 'always',
    allowEmpty: true,
    timeoutMS: 10_000,
  }
}

const configPath = process.argv[2]
if (!configPath) throw new Error('Missing Stryker config path')
const config: unknown = JSON.parse(readFileSync(configPath, 'utf8'))
try {
  await new Stryker(parseConfig(config)).runMutationTest()
} catch (error) {
  console.error(
    error instanceof Error ? (error.stack ?? error.message) : String(error),
  )
  process.exitCode = 1
}
