import { afterEach, expect, it, vi } from 'vitest'

import type { CommandResult } from '../sandbox/provider'
import { RUNNER_RESTART_COMMAND } from './image-software'
import {
  MEMORY_PROBE_COMMAND,
  RUNNER_MEMORY_RESUME_COMMAND,
  resumeKeptMemory,
} from './memory-resume'
import { WorkspaceStartError } from './workspace-start'

const DIGEST = 'script-digest'

function result(stdout: string, exitCode = 0): CommandResult {
  return { exitCode, stdout, stderr: '', timedOut: false }
}

/** A machine that answers the probe and the runner commands of a test. */
function machine(probe: string, runner: { inPlace: number; restart: number }) {
  const commands: string[] = []
  const run = async (command: string) => {
    commands.push(command)
    if (command === MEMORY_PROBE_COMMAND) return result(probe)
    if (command === RUNNER_MEMORY_RESUME_COMMAND)
      return result('', runner.inPlace)
    if (command === RUNNER_RESTART_COMMAND) return result('', runner.restart)
    throw new Error(`Unexpected command: ${command}`)
  }
  return { commands, run }
}

afterEach(() => {
  vi.restoreAllMocks()
})

it('counts a machine without the ready mark as a cold resume and touches no runner', async () => {
  const { commands, run } = machine('cold\n', { inPlace: 0, restart: 0 })
  expect(await resumeKeptMemory(run, 'workspace-one', DIGEST)).toEqual({
    programs: false,
    script: 'run',
  })
  expect(commands).toEqual([MEMORY_PROBE_COMMAND])
})

it.each([
  ['the programs of the same script still run', `running\n${DIGEST}\n`, 'keep'],
  ['the script changed since its last run', 'running\nolder-digest\n', 'run'],
  ['no program of the script still runs', `ended\n${DIGEST}\n`, 'run'],
] as const)(
  'runs the startup script again only when needed: %s',
  async (_case, probe, script) => {
    const { run } = machine(`kept\n${probe}`, { inPlace: 0, restart: 0 })
    expect(await resumeKeptMemory(run, 'workspace-one', DIGEST)).toEqual({
      programs: true,
      script,
    })
  },
)

it('reads the runner settings in place, and restarts an older runner that cannot', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const inPlace = machine(`kept\nended\n${DIGEST}\n`, {
    inPlace: 0,
    restart: 0,
  })
  await resumeKeptMemory(inPlace.run, 'workspace-one', DIGEST)
  expect(inPlace.commands).toEqual([
    MEMORY_PROBE_COMMAND,
    RUNNER_MEMORY_RESUME_COMMAND,
  ])
  const older = machine(`kept\nended\n${DIGEST}\n`, { inPlace: 2, restart: 0 })
  await resumeKeptMemory(older.run, 'workspace-one', DIGEST)
  expect(older.commands).toEqual([
    MEMORY_PROBE_COMMAND,
    RUNNER_MEMORY_RESUME_COMMAND,
    RUNNER_RESTART_COMMAND,
  ])
  expect(
    warn.mock.calls.map(([record]: unknown[]) =>
      typeof record === 'object' && record !== null && 'path' in record
        ? record.path
        : null,
    ),
  ).toEqual(['in-place', 'restarted'])
})

it('fails the start when neither the in-place read nor the restart works', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const { run } = machine(`kept\nended\n${DIGEST}\n`, {
    inPlace: 124,
    restart: 1,
  })
  await expect(
    resumeKeptMemory(run, 'workspace-one', DIGEST),
  ).rejects.toBeInstanceOf(WorkspaceStartError)
})
