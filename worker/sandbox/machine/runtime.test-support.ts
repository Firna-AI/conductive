import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { onTestFinished } from 'vitest'

import { testDirectory } from '../../test-support/test-directory'

export const execute = promisify(execFile)

/** A new folder of the test run, which the end of the test removes. */
export async function runtimeDirectory(): Promise<string> {
  const directory = await testDirectory('machine-runtime-')
  onTestFinished(() => directory.remove())
  return directory.path
}

/**
 * Runs a Python driver against one guest module. `module` is the file URL
 * of the module, from the caller's `import.meta.url`.
 */
export async function pythonRuntime(
  module: string,
  driver: string,
): Promise<unknown> {
  const directory = await runtimeDirectory()
  const source = `import importlib.util, sys, os, json, pwd, io, contextlib\nspec = importlib.util.spec_from_file_location("runtime", sys.argv[1])\nruntime = importlib.util.module_from_spec(spec)\nspec.loader.exec_module(runtime)\ndirectory = sys.argv[2]\n${driver}`
  const result = await execute(
    'python3',
    ['-B', '-c', source, fileURLToPath(module), directory],
    { encoding: 'utf8' },
  )
  return JSON.parse(result.stdout)
}
