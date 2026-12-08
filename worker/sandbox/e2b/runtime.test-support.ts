import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath, URL as NodeURL } from 'node:url'

import { onTestFinished } from 'vitest'

import { execute } from '../machine/runtime.test-support'

export { execute } from '../machine/runtime.test-support'

export async function runtimeDirectory(): Promise<string> {
  const parent = join(process.cwd(), '.context/e2b-backup-provider')
  await mkdir(parent, { recursive: true })
  const directory = await mkdtemp(join(parent, 'runtime-'))
  onTestFinished(() => rm(directory, { recursive: true, force: true }))
  return directory
}

export async function pythonRuntime(
  module: 'file-write.py',
  driver: string,
): Promise<unknown> {
  const directory = await runtimeDirectory()
  const path = fileURLToPath(new NodeURL(module, import.meta.url))
  const source = `import importlib.util, sys, os, json, pwd, io, contextlib\nspec = importlib.util.spec_from_file_location("runtime", sys.argv[1])\nruntime = importlib.util.module_from_spec(spec)\nspec.loader.exec_module(runtime)\ndirectory = sys.argv[2]\n${driver}`
  const result = await execute(
    'python3',
    ['-B', '-c', source, path, directory],
    { encoding: 'utf8' },
  )
  return JSON.parse(result.stdout)
}
