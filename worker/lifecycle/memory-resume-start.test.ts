import { expect, it } from 'vitest'

import { setupBackendTests } from './backend-test-hooks'
import { RUNNER_RESTART_COMMAND } from './image-software'
import {
  MEMORY_PROBE_COMMAND,
  RUNNER_MEMORY_RESUME_COMMAND,
} from './memory-resume'
import { actionContext, instaboxWorkspace } from './memory-stop.test-support'
import { STARTUP_SCOPE } from './startup-unit'
import { revokeWorkspaceToken } from './tokens'
import { stopWorkspaceSandbox } from './workspace-actions'
import { resumeWorkspace } from './workspace-resume'

const fixtureForTest = setupBackendTests()

/**
 * An idle stop that keeps memory, then a resume that runs until its
 * startup command started. The machine answers the memory probe as given.
 */
async function resumeAfterMemoryStop(
  fixture: ReturnType<typeof fixtureForTest>,
  probe: string,
  beforeResume: (workspaceId: string) => Promise<void> = async () => {},
) {
  const workspace = await instaboxWorkspace(fixture)
  const { server, start, workspaceId } = workspace
  await stopWorkspaceSandbox(actionContext(fixture, workspaceId), 'memory')
  await fixture.runtime.workspace(workspaceId).lifecycleStopped()
  await beforeResume(workspaceId)
  server.guest.respond = (command) =>
    command === MEMORY_PROBE_COMMAND
      ? { exitCode: 0, stdout: probe, stderr: '', timedOut: false }
      : undefined
  await resumeWorkspace(
    fixture.runtime,
    fixture.org.id,
    workspaceId,
    fixture.user.id,
  )
  for (let step = 0; step < 12; step++) {
    const job = await start.job()
    if (job?.phase === 'startup' && job.processId !== null) break
    await start.advance()
  }
  const job = await start.job()
  const steps = (await workspace.lifecycle())?.start?.steps.map(
    ({ id, label, state }) => [id, label, state],
  )
  const startup = server.guest.helpers.find(
    (helper) =>
      helper.kind === 'command' &&
      typeof helper.command === 'string' &&
      helper.command.includes('/run/conductive/workspace-ready'),
  )?.command
  return { ...workspace, job, steps, startup: String(startup) }
}

it('resumes with the programs, reads the runner settings again in place, and runs no second runner', async () => {
  const fixture = fixtureForTest()
  const { server, job, steps, startup } = await resumeAfterMemoryStop(
    fixture,
    'kept\nended\n',
  )
  expect(job).toMatchObject({
    resumeMode: 'memory',
    keptMemory: { programs: true, script: 'run' },
  })
  expect(server.machines.get('sandbox-one')?.processesPreserved).toBe(true)
  expect(
    server.guest.commands.filter((command) =>
      [MEMORY_PROBE_COMMAND, RUNNER_MEMORY_RESUME_COMMAND].includes(command),
    ),
  ).toEqual([MEMORY_PROBE_COMMAND, RUNNER_MEMORY_RESUME_COMMAND])
  expect(steps).toEqual([
    [
      'disk',
      'Resuming with your files and programs as you left them',
      'completed',
    ],
    ['startup', 'Applying your startup script', 'running'],
  ])
  expect(startup).toContain(
    `systemd-run --scope --quiet --collect --unit=${STARTUP_SCOPE}`,
  )
  expect(startup).not.toContain(RUNNER_RESTART_COMMAND)
})

it('boots cold, with the memory discarded, after the workspace token was revoked', async () => {
  const fixture = fixtureForTest()
  const { server, job, steps, startup } = await resumeAfterMemoryStop(
    fixture,
    'kept\nended\n',
    (workspaceId) =>
      revokeWorkspaceToken(
        fixture.runtime.env.DB,
        workspaceId,
        fixture.runtime.dependencies.now(),
      ),
  )
  expect(job).toMatchObject({ resumeMode: 'cold' })
  expect(job?.keptMemory).toBeUndefined()
  expect(server.guest.commands).not.toContain(MEMORY_PROBE_COMMAND)
  expect(server.machines.get('sandbox-one')?.processesPreserved).toBeUndefined()
  expect(steps?.[0]).toEqual([
    'disk',
    'Resuming with your files as you left them',
    'completed',
  ])
  expect(startup).toContain(RUNNER_RESTART_COMMAND)
})
