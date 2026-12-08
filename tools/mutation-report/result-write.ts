import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { MutationRun } from './types.ts'

/**
 * Writes the result of a run as `result.json` in the output folder, and
 * gives the path of the file. It creates the folder when it is missing.
 */
export function writeMutationRun(
  outputDirectory: string,
  run: MutationRun,
): string {
  mkdirSync(outputDirectory, { recursive: true })
  const path = join(outputDirectory, 'result.json')
  writeFileSync(path, `${JSON.stringify(run, null, 2)}\n`)
  return path
}
