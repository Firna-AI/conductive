import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { MutationProject } from './projects.ts'

export interface StrykerConfigFile {
  testRunner: 'vitest'
  vitest: {
    configFile: string
    related: true
    pool: 'forks'
  }
  plugins: string[]
  reporters: string[]
  mutate: string[]
  testFiles: string[]
  coverageAnalysis: 'perTest'
  inPlace: true
  ignoreStatic: true
  tempDirName: string
  jsonReporter: { fileName: string }
  dryRunTimeoutMinutes: number
  cleanTempDir: 'always'
  allowEmpty: true
  timeoutMS: number
}

export function makeStrykerConfig(input: {
  project: MutationProject
  mutate: string[]
  testFiles: string[]
  pluginPath: string
  eventsPath: string
  outputDirectory: string
  remainingMinutes: number
}): StrykerConfigFile {
  const jsonPath = resolve(
    input.outputDirectory,
    `stryker-${input.project.name}.json`,
  )
  const tempDirName = resolve(
    input.outputDirectory,
    `stryker-tmp-${input.project.name}`,
  )
  mkdirSync(dirname(jsonPath), { recursive: true })
  const config: StrykerConfigFile = {
    testRunner: 'vitest',
    vitest: {
      configFile: input.project.vitestConfig,
      related: true,
      pool: 'forks',
    },
    plugins: [input.pluginPath, '@stryker-mutator/vitest-runner'],
    reporters: ['progress', 'mutation-report-events'],
    mutate: input.mutate,
    testFiles: input.testFiles,
    coverageAnalysis: 'perTest',
    inPlace: true,
    ignoreStatic: true,
    tempDirName,
    jsonReporter: {
      fileName: resolve(
        input.outputDirectory,
        `stryker-${input.project.name}-report.json`,
      ),
    },
    dryRunTimeoutMinutes: Math.max(1, Math.ceil(input.remainingMinutes)),
    cleanTempDir: 'always',
    allowEmpty: true,
    timeoutMS: 10_000,
  }
  writeFileSync(jsonPath, `${JSON.stringify(config, null, 2)}\n`)
  writeFileSync(input.eventsPath, '')
  return config
}
