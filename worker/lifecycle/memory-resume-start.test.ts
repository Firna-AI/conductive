import { expect, it } from 'vitest'

import { encrypt } from '../security/crypto'
import { setupBackendTests } from './backend-test-hooks'
import { RUNNER_RESTART_COMMAND } from './image-software'
import {
  MEMORY_PROBE_COMMAND,
  RUNNER_MEMORY_RESUME_COMMAND,
} from './memory-resume'
import { actionContext, instaboxWorkspace } from './memory-stop.test-support'
import type { OrgEnvironment } from './org-environment'
import { runningOutputSecrets } from './output-secrets'
import { orgEnvironmentContext } from './settings-data'
import { STARTUP_SCOPE } from './startup-unit'
import { revokeWorkspaceToken } from './tokens'
import { stopWorkspaceSandbox } from './workspace-actions'
import { resumeWorkspace } from './workspace-resume'

const fixtureForTest = setupBackendTests()

/** Saves the env vars of the org with one secret, as the Env vars tab does. */
async function saveOrgSecret(
  fixture: ReturnType<typeof fixtureForTest>,
  value: string,
) {
  const { env } = fixture.runtime
  const environment: OrgEnvironment = { API_TOKEN: { value, secret: true } }
  const ciphertext = await encrypt(
    JSON.stringify(environment),
    orgEnvironmentContext(fixture.org.id),
    env.BOAT_KEY_ENCRYPTION_KEY,
  )
  await env.DB.prepare(
    'UPDATE settings SET env_vars_ciphertext = ? WHERE org_id = ?',
  )
    .bind(ciphertext, fixture.org.id)
    .run()
}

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

it('resumes with the programs, reads the runner settings again in place, runs no second runner, and still hides the secrets of the start before the stop', async () => {
  const fixture = fixtureForTest()
  await saveOrgSecret(fixture, 'secret-before-the-stop')
  const { server, job, steps, startup, workspaceId } =
    await resumeAfterMemoryStop(fixture, 'kept\nended\n', () =>
      saveOrgSecret(fixture, 'secret-after-the-stop'),
    )
  // A program that kept running can still print the value of the start before.
  expect(
    (
      await runningOutputSecrets(fixture.runtime.env, {
        id: workspaceId,
        orgId: fixture.org.id,
      })
    ).toSorted(),
  ).toEqual(['secret-after-the-stop', 'secret-before-the-stop'])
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
