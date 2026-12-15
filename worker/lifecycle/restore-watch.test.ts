import { expect, it } from 'vitest'

import { shellArgument } from '../terminal/privileged'
import { TERMINAL_RESTORE_MARKER } from '../terminal/scripts'
import { setupBackendTests } from './backend-test-hooks'
import type { backendFixture } from './backend-test-support'
import { createCompletedWorkspace } from './completed-creation-test-support'
import { resumeCompletedWorkspace } from './completed-resume-test-support'
import { FIRST_MESSAGE } from './durable-test-support'
import { DISK_KEEPALIVE_MS } from './durable-types'
import { readyWorkspace } from './software-restart.test-support'
import { stopWorkspaceSandbox } from './workspace-actions'
import { suspendOrg } from '../operator/suspend-org'

const fixtureForTest = setupBackendTests()
type Fixture = Awaited<ReturnType<typeof backendFixture>>

async function startWorkspace(fixture: Fixture) {
  const { runtime, org, user } = fixture
  const created = await fixture.run(() =>
    createCompletedWorkspace(runtime, org.id, user, {
      repositoryId: fixture.repositoryId,
      firstMessage: FIRST_MESSAGE,
    }),
  )
  const id = created.workspace.id
  const actor = fixture.actors.get(id)
  if (!actor) throw new Error('Missing workspace controller')
  return { actor, id, startedAt: runtime.dependencies.now() }
}

function markerCommands(fixture: Fixture, detached = false) {
  return fixture.boat.commandRequests.filter(
    (request) =>
      request.detached === detached &&
      request.command.includes(TERMINAL_RESTORE_MARKER),
  )
}

it('writes the restore marker once after hydration and keeps the watch across a workspace restart', async () => {
  const fixture = fixtureForTest()
  fixture.boat.hydrated = false
  const { actor, id, startedAt } = await startWorkspace(fixture)
  const reads = fixture.boat.sandboxReads.length
  await fixture.advanceTo(startedAt + 4_999, id)
  expect(fixture.boat.sandboxReads.slice(reads)).toEqual([])
  await fixture.advanceTo(startedAt + 5_000, id)
  expect(fixture.boat.sandboxReads.slice(reads)).toEqual(['bx_1'])
  expect(markerCommands(fixture)).toEqual([])
  expect(await actor.storage.getAlarm()).toBe(startedAt + 10_000)
  await actor.restart()
  fixture.boat.hydrated = true
  await fixture.advanceTo(startedAt + 10_000, id)
  const markers = markerCommands(fixture)
  expect(markers).toEqual([
    {
      sandboxId: 'bx_1',
      command: expect.stringContaining('sudo -n -- /bin/sh -c '),
      detached: false,
    },
  ])
  expect(markers[0]?.command.replaceAll(`'"'"'`, "'")).toContain(
    `touch ${shellArgument(TERMINAL_RESTORE_MARKER)}`,
  )
  await fixture.advanceTo(startedAt + 15_000, id)
  expect(fixture.boat.sandboxReads.slice(reads)).toEqual(['bx_1', 'bx_1'])
  expect(markerCommands(fixture)).toHaveLength(1)
})

it('marks a restore reported complete in the first command of create and resume', async () => {
  const fixture = fixtureForTest()
  const { runtime, org, user } = fixture
  const { actor, id, startedAt } = await startWorkspace(fixture)
  expect(markerCommands(fixture, true)).toEqual([
    expect.objectContaining({ command: expect.stringContaining('/fetch') }),
  ])
  await fixture.advanceTo(startedAt + 5_000, id)
  expect(markerCommands(fixture)).toHaveLength(1)
  await stopWorkspaceSandbox(
    {
      env: runtime.env,
      dependencies: runtime.dependencies,
      orgId: org.id,
      workspaceId: id,
    },
    'cold',
  )
  await actor.endpoint().lifecycleStopped()
  await fixture.run(() =>
    resumeCompletedWorkspace(runtime, org.id, id, user.id),
  )
  const resumedAt = runtime.dependencies.now()
  expect(markerCommands(fixture, true)).toEqual([
    expect.objectContaining({ command: expect.stringContaining('/fetch') }),
    expect.objectContaining({ command: expect.stringContaining('/startup') }),
  ])
  expect(markerCommands(fixture)).toHaveLength(1)
  await fixture.advanceTo(resumedAt + 5_000, id)
  expect(markerCommands(fixture)).toHaveLength(2)
  const reads = fixture.boat.sandboxReads.length
  await fixture.advanceTo(resumedAt + 10_000, id)
  expect(fixture.boat.sandboxReads).toHaveLength(reads)
  expect(markerCommands(fixture)).toHaveLength(2)
})

it('ends the foreground watch at stop and marks a restored disk during retention', async () => {
  const fixture = fixtureForTest()
  const { runtime, org } = fixture
  fixture.boat.hydrated = false
  const { actor, id, startedAt } = await startWorkspace(fixture)
  const reads = fixture.boat.sandboxReads.length
  await fixture.advanceTo(startedAt + 5_000, id)
  expect(fixture.boat.sandboxReads.slice(reads)).toEqual(['bx_1'])
  await stopWorkspaceSandbox(
    {
      env: runtime.env,
      dependencies: runtime.dependencies,
      orgId: org.id,
      workspaceId: id,
    },
    'cold',
  )
  await actor.endpoint().lifecycleStopped()
  fixture.boat.hydrated = true
  const stoppedReads = fixture.boat.sandboxReads.length
  await fixture.advanceTo(startedAt + 10_000, id)
  expect(fixture.boat.sandboxReads).toHaveLength(stoppedReads)
  fixture.boat.hydrated = false
  await fixture.setTime(runtime.dependencies.now() + DISK_KEEPALIVE_MS)
  for (let step = 0; step < 3; step++) await actor.endpoint().advance()
  expect(markerCommands(fixture)).toEqual([])
  fixture.boat.hydrated = true
  await actor.endpoint().advance()
  expect(markerCommands(fixture)).toEqual([
    expect.objectContaining({ sandboxId: 'bx_1', detached: false }),
  ])
  await actor.endpoint().advance()
  expect(fixture.boat.resumeIds).toEqual(['bx_1'])
  expect((await actor.endpoint().readLifecycle())?.state).toBe('stopped')
  const retainedReads = fixture.boat.sandboxReads.length
  await fixture.advanceTo(runtime.dependencies.now() + 5_000, id)
  expect(fixture.boat.sandboxReads).toHaveLength(retainedReads)
  expect(markerCommands(fixture)).toHaveLength(1)
})

it.each([
  { native: 'archiving', expected: 'ready' },
  { native: 'archived', expected: 'stopped' },
  { native: 'error', expected: 'error' },
] as const)(
  'ends the restore watch without a marker when Boat reports $native',
  async ({ native, expected }) => {
    const fixture = fixtureForTest()
    fixture.boat.hydrated = false
    const { actor, id, startedAt } = await startWorkspace(fixture)
    fixture.boat.states.set('bx_1', native)
    fixture.boat.hydrated = true
    await fixture.advanceTo(startedAt + 5_000, id)
    expect((await actor.endpoint().readLifecycle())?.state).toBe(expected)
    expect(markerCommands(fixture)).toEqual([])
    fixture.boat.states.set('bx_1', 'ready')
    await fixture.advanceTo(startedAt + 10_000, id)
    expect(markerCommands(fixture)).toEqual([])
  },
)

it.each(['start', 'error', 'archive'] as const)(
  'ends an unfinished restore watch at a new workspace %s',
  async (event) => {
    const fixture = fixtureForTest()
    fixture.boat.hydrated = false
    const { actor, id, startedAt } = await startWorkspace(fixture)
    const reads = fixture.boat.sandboxReads.length
    await fixture.advanceTo(startedAt + 5_000, id)
    expect(fixture.boat.sandboxReads.slice(reads)).toEqual(['bx_1'])
    if (event === 'start') await actor.endpoint().beginLifecycleStart('resume')
    else if (event === 'error')
      await actor.endpoint().lifecycleFailed({
        code: 'sandbox_failed',
        message: 'The cloud computer stopped with an error. Try again.',
        log: null,
      })
    else await actor.endpoint().clearLifecycle()
    fixture.boat.hydrated = true
    await fixture.advanceTo(startedAt + 10_000, id)
    expect(markerCommands(fixture)).toEqual([])
  },
)

it('ends the restore watch when an org suspension leaves its stop pending', async () => {
  const fixture = fixtureForTest()
  fixture.boat.hydrated = false
  fixture.boat.stopReplyState = 'running'
  const { actor, id, startedAt } = await startWorkspace(fixture)
  expect(await actor.endpoint().readLifecycle()).toMatchObject({
    restoreWatchAt: startedAt + 5_000,
  })
  expect(
    await suspendOrg(fixture.runtime, fixture.org.id, fixture.user.id),
  ).toMatchObject({ pendingWorkspaceIds: [id] })
  expect(
    (await actor.endpoint().readLifecycle())?.restoreWatchAt,
  ).toBeUndefined()
  fixture.boat.hydrated = true
  await fixture.advanceTo(startedAt + 35_000, id)
  expect(markerCommands(fixture)).toEqual([])
})

it('writes the restore marker after a software restart fails with the sandbox still running', async () => {
  const fixture = fixtureForTest()
  fixture.boat.hydrated = false
  const { softwareRestart, lifecycle, workspaceId } =
    await readyWorkspace(fixture)
  const startedAt = fixture.runtime.dependencies.now()
  fixture.boat.synchronousExitCode = 1
  await expect(softwareRestart()).rejects.toMatchObject({
    code: 'restart_failed',
  })
  fixture.boat.synchronousExitCode = 0
  const reads = fixture.boat.sandboxReads.length

  await fixture.advanceTo(startedAt + 5_000, workspaceId)
  expect(markerCommands(fixture)).toEqual([])
  fixture.boat.hydrated = true
  await fixture.advanceTo(startedAt + 10_000, workspaceId)
  expect(markerCommands(fixture)).toMatchObject([
    { sandboxId: 'bx_1', detached: false },
  ])
  expect(fixture.boat.sandboxReads.slice(reads)).toEqual(['bx_1', 'bx_1'])
  expect(fixture.boat.stopIds).toEqual([])
  expect(await lifecycle()).toMatchObject({
    state: 'error',
    error: { code: 'restart_failed' },
  })
})

it('keeps the restore watch after Boat read and marker command errors', async () => {
  const fixture = fixtureForTest()
  fixture.boat.hydrated = false
  const { actor, id, startedAt } = await startWorkspace(fixture)
  fixture.boat.beforeSandboxRead = async () => {
    throw new Error('Boat read failed')
  }
  await fixture.advanceTo(startedAt + 5_000, id)
  expect(await actor.storage.getAlarm()).toBe(startedAt + 35_000)
  expect(markerCommands(fixture)).toEqual([])
  fixture.boat.beforeSandboxRead = undefined
  await fixture.advanceTo(startedAt + 35_000, id)
  expect(await actor.storage.getAlarm()).toBe(startedAt + 40_000)
  fixture.boat.hydrated = true
  fixture.boat.synchronousExitCode = 1
  await fixture.advanceTo(startedAt + 40_000, id)
  expect(await actor.storage.getAlarm()).toBe(startedAt + 70_000)
  expect(markerCommands(fixture)).toHaveLength(1)
  fixture.boat.synchronousExitCode = 0
  await fixture.advanceTo(startedAt + 70_000, id)
  expect(markerCommands(fixture)).toHaveLength(2)
  const reads = fixture.boat.sandboxReads.length
  await fixture.advanceTo(startedAt + 75_000, id)
  expect(fixture.boat.sandboxReads).toHaveLength(reads)
  expect(markerCommands(fixture)).toHaveLength(2)
})
