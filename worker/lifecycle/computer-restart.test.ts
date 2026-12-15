import { expect, it } from 'vitest'

import { restartCopy } from '../../src/ui/components/workspace/restartCopy'
import { HttpError } from '../http'
import { setupBackendTests } from './backend-test-hooks'
import type { DurableLifecycleState } from './durable-types'
import { UPDATE_CHECK_COMMAND } from './software-restart'
import { readyWorkspace } from './software-restart.test-support'
import { advanceToRunner } from './start-resume-test-support'

const fixtureForTest = setupBackendTests()
/** The time limit of each start, which the start after Restart has. */
const START_LIMIT_MS = 20 * 60 * 1_000
/** The limit of a Restart whose start was never admitted. */
const FIRST_STEP_LIMIT_MS = 3 * 60 * 1_000

async function refusal(operation: Promise<unknown>): Promise<HttpError> {
  const error: unknown = await operation.catch((caught: unknown) => caught)
  if (!(error instanceof HttpError)) throw new Error('Expected a refusal.')
  return error
}

function steps(lifecycle: DurableLifecycleState | undefined) {
  return lifecycle?.start?.steps.map(({ label, state }) => [label, state])
}

it('checks for updates, stops the cloud computer cold, starts it fresh until the runner is ready, and keeps the create result', async () => {
  const { fixture, actor, start, restart, lifecycle, commands } =
    await readyWorkspace(fixtureForTest())
  const startedAt = fixture.runtime.dependencies.now()
  expect(await restart()).toEqual({ updateCheck: 'ok' })
  expect(commands()).toEqual([UPDATE_CHECK_COMMAND])
  expect(await lifecycle()).toMatchObject({
    state: 'starting',
    start: { kind: 'resume', fresh: true, startedAt },
  })
  expect(steps(await lifecycle())).toEqual([
    ['Ending every program', 'running'],
  ])
  expect((await start.job())?.deadlineAt).toBe(startedAt + START_LIMIT_MS)
  await advanceToRunner(start)
  expect(fixture.boat.stopIds).toEqual(['bx_1'])
  expect(fixture.boat.resumeIds).toEqual(['bx_1'])
  // A start that the runner reports has no mark, and the record keeps its own.
  await actor.endpoint().reportRunnerLifecycle({
    type: 'start.updated',
    start: { kind: 'resume', startedAt, steps: [] },
  })
  expect((await lifecycle())?.start).toMatchObject({ fresh: true })
  await actor.endpoint().reportRunnerLifecycle({ type: 'runner.ready' })
  await start.tick(fixture.runtime.dependencies.now())
  expect(await start.wait()).toEqual({ ok: true })
  expect(steps(await lifecycle())).toEqual([
    ['Ending every program', 'completed'],
    ['Starting fresh with your files', 'completed'],
    ['Applying your startup script', 'completed'],
    ['Starting the agent', 'completed'],
  ])
  expect(await lifecycle()).toMatchObject({
    state: 'ready',
    error: null,
    start: { kind: 'resume', fresh: true },
  })
  // A repeat of the create request still gets the result of the create.
  expect(await start.endpoint.readCreationLifecycleResult()).toEqual({
    ok: true,
  })
})

it('restarts with the installed software when the update check fails', async () => {
  const { fixture, start, restart, commands } =
    await readyWorkspace(fixtureForTest())
  fixture.boat.beforeCommand = async (command) => {
    fixture.boat.synchronousExitCode = command === UPDATE_CHECK_COMMAND ? 1 : 0
  }
  expect(await restart()).toEqual({ updateCheck: 'failed' })
  expect(commands()).toEqual([UPDATE_CHECK_COMMAND])
  await advanceToRunner(start)
  expect(fixture.boat.stopIds).toEqual(['bx_1'])
})

it('shows the error state with the words of a failed Restart when the start fails', async () => {
  const { fixture, start, restart, lifecycle } =
    await readyWorkspace(fixtureForTest())
  await restart()
  fixture.boat.commandExitCode = 1
  for (let step = 0; step < 16; step++) {
    if ((await lifecycle())?.state === 'error') break
    await start.advance()
  }
  expect(await lifecycle()).toMatchObject({
    state: 'error',
    error: {
      code: 'workspace_start_failed',
      message: restartCopy.computerFailed,
    },
  })
})

it('fails a Restart whose stop leaves the cloud computer in the error state, with no resume', async () => {
  const { fixture, start, restart, lifecycle } =
    await readyWorkspace(fixtureForTest())
  fixture.boat.stopReplyState = 'error'
  await restart()
  for (let round = 0; round < 4; round++) {
    if ((await lifecycle())?.state === 'error') break
    await start.advance()
  }
  expect(await lifecycle()).toMatchObject({
    state: 'error',
    error: {
      code: 'workspace_start_failed',
      message: restartCopy.computerFailed,
    },
  })
  expect(steps(await lifecycle())).toEqual([['Ending every program', 'failed']])
  expect(fixture.boat.resumeIds).toEqual([])
})

it('waits with no second stop while the cloud computer stops, then starts it', async () => {
  const { fixture, start, restart } = await readyWorkspace(fixtureForTest())
  fixture.boat.stopReplyState = 'archiving'
  await restart()
  for (let round = 0; round < 3; round++) await start.advance()
  expect(fixture.boat.stopIds).toEqual(['bx_1'])
  expect(fixture.boat.resumeIds).toEqual([])
  fixture.boat.states.set('bx_1', 'archived')
  await advanceToRunner(start)
  expect(fixture.boat.stopIds).toEqual(['bx_1'])
  expect(fixture.boat.resumeIds).toEqual(['bx_1'])
})

it('asks for the stop again while the cloud computer still runs after it, then starts it', async () => {
  const { fixture, start, restart } = await readyWorkspace(fixtureForTest())
  fixture.boat.stopReplyState = 'ready'
  await restart()
  await start.advance()
  expect(fixture.boat.stopIds).toEqual(['bx_1'])
  fixture.boat.stopReplyState = 'archived'
  await start.advance()
  expect(fixture.boat.stopIds).toEqual(['bx_1', 'bx_1'])
  await advanceToRunner(start)
  expect(fixture.boat.resumeIds).toEqual(['bx_1'])
})

it('fails a Restart whose start was never admitted at the time limit of its first step', async () => {
  const { fixture, actor, workspaceId, lifecycle } =
    await readyWorkspace(fixtureForTest())
  const startedAt = fixture.runtime.dependencies.now()
  await actor.native.api.lifecycleRpc.softwareRestart(workspaceId, 'computer')
  await fixture.advanceTo(startedAt + FIRST_STEP_LIMIT_MS - 1_000, workspaceId)
  expect((await lifecycle())?.state).toBe('starting')
  await fixture.advanceTo(startedAt + FIRST_STEP_LIMIT_MS, workspaceId)
  expect(await lifecycle()).toMatchObject({
    state: 'error',
    error: { code: 'restart_failed', message: restartCopy.computerFailed },
  })
  expect(steps(await lifecycle())).toEqual([['Ending every program', 'failed']])
})

it('refuses a workspace that does not run, an archived one, and a person outside the org', async () => {
  const { fixture, workspaceId, restart, commands } =
    await readyWorkspace(fixtureForTest())
  await restart()
  const busy = await refusal(restart())
  expect([busy.status, busy.code]).toEqual([409, 'workspace_not_running'])
  expect(commands()).toEqual([UPDATE_CHECK_COMMAND])
  const outsider = await refusal(restart('user-outside'))
  expect(outsider.status).toBe(404)
  await fixture.runtime.env.DB.prepare(
    'UPDATE workspaces SET archived_at = 1 WHERE id = ?',
  )
    .bind(workspaceId)
    .run()
  const archived = await refusal(restart())
  expect([archived.status, archived.code]).toEqual([
    409,
    'workspace_not_running',
  ])
  expect(commands()).toHaveLength(1)
})
