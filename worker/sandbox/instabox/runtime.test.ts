import { readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath, URL as NodeURL } from 'node:url'

import { expect, it } from 'vitest'

import { execute, runtimeDirectory } from '../machine/runtime.test-support'

async function helper(name: 'launcher.py' | 'file-input.py') {
  return readFile(fileURLToPath(new NodeURL(name, import.meta.url)), 'utf8')
}

/** Runs a shipped helper with its arguments and optional standard input. */
async function run(source: string, args: string[], input = '') {
  const pending = execute('python3', ['-B', '-c', source, ...args], {
    encoding: 'utf8',
  })
  pending.child.stdin?.end(input)
  try {
    const result = await pending
    return { code: 0, pid: pending.child.pid, lines: result.stdout.split('\n') }
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? error.code
        : null
    return { code, pid: pending.child.pid, lines: [] }
  }
}

const probe =
  'import json, os, sys\nprint(json.dumps({"pid": os.getpid(), "sid": os.getsid(0), "config": json.loads(sys.argv[1])}), flush=True)'

it('prints the process ID of the helper first and passes its config', async () => {
  const result = await run(await helper('launcher.py'), [
    'wait',
    probe,
    '{"kind":"probe"}',
  ])

  const [start, line] = result.lines.map((value) =>
    value ? JSON.parse(value) : null,
  )
  expect(result.code).toBe(0)
  expect(start).toEqual({ pid: result.pid })
  expect(line).toMatchObject({ pid: result.pid, config: { kind: 'probe' } })
})

it('detaches the helper into a session of its own and relays its ready line', async () => {
  const result = await run(await helper('launcher.py'), [
    'detach',
    probe,
    '{"kind":"probe"}',
  ])

  const [start, line] = result.lines.map((value) =>
    value ? JSON.parse(value) : null,
  )
  expect(result.code).toBe(0)
  expect(start.pid).not.toBe(result.pid)
  expect(line).toEqual({
    pid: start.pid,
    sid: start.pid,
    config: { kind: 'probe' },
  })
})

it('writes the exact input to an existing file and refuses another size or a missing file', async () => {
  const directory = await runtimeDirectory()
  const path = join(directory, 'env.sh')
  await writeFile(path, 'old', { mode: 0o600 })
  const source = await helper('file-input.py')

  const written = await run(
    source,
    [JSON.stringify({ path, sizeBytes: 6 })],
    'héllo',
  )
  const mismatch = await run(
    source,
    [JSON.stringify({ path, sizeBytes: 9 })],
    'hi',
  )
  const missing = await run(
    source,
    [JSON.stringify({ path: join(directory, 'missing'), sizeBytes: 2 })],
    'hi',
  )

  expect([written.code, mismatch.code, missing.code]).toEqual([0, 1, 1])
  expect(await readFile(path, 'utf8')).toBe('héllo')
  expect((await stat(path)).mode & 0o777).toBe(0o600)
  await expect(stat(join(directory, 'missing'))).rejects.toMatchObject({
    code: 'ENOENT',
  })
})
