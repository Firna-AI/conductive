import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { MutationRun } from './types.ts'

/** The path of the result file in an output folder. */
export function resultPath(outputDirectory: string): string {
  return join(outputDirectory, 'result.json')
}

/**
 * Writes the result of a run as `result.json` in the output folder, and
 * gives the path of the file. It creates the folder when it is missing.
 */
export function writeMutationRun(
  outputDirectory: string,
  run: MutationRun,
): string {
  mkdirSync(outputDirectory, { recursive: true })
  const path = resultPath(outputDirectory)
  writeFileSync(path, `${JSON.stringify(run, null, 2)}\n`)
  return path
}
