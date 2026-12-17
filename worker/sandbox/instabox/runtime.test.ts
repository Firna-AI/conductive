import { readFile } from 'node:fs/promises'
import { fileURLToPath, URL as NodeURL } from 'node:url'

import { expect, it } from 'vitest'

import { execute } from '../machine/runtime.test-support'

async function launcher() {
  return readFile(
    fileURLToPath(new NodeURL('launcher.py', import.meta.url)),
    'utf8',
  )
}

/** Runs the shipped launcher with its arguments and no standard input. */
async function run(source: string, args: string[]) {
  const pending = execute('python3', ['-B', '-c', source, ...args], {
    encoding: 'utf8',
  })
  pending.child.stdin?.end()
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
  const result = await run(await launcher(), [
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
  const result = await run(await launcher(), [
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
