import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { WORKSPACE_ID } from '../chat/harness.test-support'
import { createHarness, type TestHarness } from '../test-support/harness'
import {
  computerRestartLifecycle,
  restartingLifecycle,
} from './durable-restart'
import { beginningLifecycleStart, initialLifecycle } from './durable-start'
import { FIRST_MESSAGE } from './durable-test-support'
import type { DurableLifecycleState } from './durable-types'
import { repositoryChangeFixture } from './repository-change.test-support'
import { readWorkspace } from './workspace-data'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
})
afterAll(async () => {
  await harness.dispose()
})

it('refuses a change by a removed member, in a suspended org, in an archived workspace, and to a repository that the sandbox does not hold', async () => {
  const cases = [
    {
      name: 'member removed',
      sql: 'DELETE FROM org_members WHERE user_id = ?',
      bind: 'member',
      status: 404,
      code: 'workspace_not_found',
    },
    {
      name: 'org suspended',
      sql: 'UPDATE orgs SET suspended_at = 1 WHERE id = ?',
      status: 403,
      code: 'org_suspended',
    },
    {
      name: 'workspace archived',
      sql: 'UPDATE workspaces SET archived_at = 1 WHERE org_id = ?',
      status: 409,
      code: 'workspace_archived',
    },
    {
      name: 'repository not chosen',
      sql: "UPDATE repositories SET selected = 0 WHERE id = 'billing' AND org_id = ?",
      status: 404,
      code: 'repository_unavailable',
    },
    {
      name: 'workspace without a record of its folders',
      sql: 'UPDATE workspace_runtime SET repository_locations_json = NULL WHERE org_id = ?',
      status: 404,
      code: 'repository_unavailable',
    },
  ]
  for (const scenario of cases) {
    await harness.reset()
    const f = await repositoryChangeFixture(harness)
    await f.env.DB.prepare(scenario.sql)
      .bind(scenario.bind === 'member' ? f.member.id : f.org.id)
      .run()
    await expect(f.start(), scenario.name).rejects.toMatchObject({
      status: scenario.status,
      code: scenario.code,
    })
    expect(await f.active(), scenario.name).toBeUndefined()
  }
  await harness.reset()
  const f = await repositoryChangeFixture(harness)
  await expect(f.start({ repositoryId: 'unheld' })).rejects.toMatchObject({
    status: 404,
    code: 'repository_unavailable',
    message:
      "This cloud computer doesn't have this repository. Create a new workspace to use it.",
  })
  await expect(f.start({ repositoryId: 'repo' })).rejects.toMatchObject({
    status: 409,
    code: 'workspace_repository_current',
  })
  await expect(
    f.start({ expectedBranch: 'stale/branch' }),
  ).rejects.toMatchObject({ status: 409, code: 'workspace_repository_changed' })
  const ready: DurableLifecycleState = {
    ...initialLifecycle(
      {
        workspaceId: WORKSPACE_ID,
        orgId: f.org.id,
        firstMessage: FIRST_MESSAGE,
      },
      1,
    ),
    state: 'ready',
    runnerConnected: true,
    startupPrepared: true,
  }
  // Restart after the admission of its start, and an automatic restart.
  f.controls.lifecycle = beginningLifecycleStart(
    computerRestartLifecycle(ready, WORKSPACE_ID, 2),
    'resume',
    3,
    true,
  )
  await expect(f.start()).rejects.toMatchObject({
    status: 409,
    code: 'workspace_restarting',
    message: 'The cloud computer is restarting. Try again when it is ready.',
  })
  f.controls.lifecycle = {
    ...restartingLifecycle(ready, WORKSPACE_ID, 2),
    automaticRestartAt: 2,
  }
  await expect(f.start()).rejects.toMatchObject({
    status: 409,
    code: 'workspace_restarting',
    message: 'The software is restarting. Try again when it is ready.',
  })
  expect(f.boat.commandRequests).toEqual([])
})

it('refuses a change while a turn runs', async () => {
  const f = await repositoryChangeFixture(harness)
  const session = await f.createSession()
  const runner = await f.connect()
  runner.emit({ type: 'runner.ready' })
  await f.drain()
  await f.send(session.id)
  await expect(f.start()).rejects.toMatchObject({
    status: 409,
    code: 'workspace_turn_running',
    message: 'Wait for the agent to finish, then try again.',
  })
  expect(await f.active()).toBeUndefined()
  runner.disconnect()
})

it('refuses a runner that cannot move with "Restart the cloud computer, then try again.", at admission and after a resume', async () => {
  const f = await repositoryChangeFixture(harness)
  f.controls.runner = { state: 'hello', canMove: false }
  await expect(f.start()).rejects.toMatchObject({
    status: 409,
    code: 'workspace_software_outdated',
    message: 'Restart the cloud computer, then try again.',
  })
  expect(await f.active()).toBeUndefined()
  await f.env.DB.prepare("UPDATE workspaces SET state = 'stopped' WHERE id = ?")
    .bind(WORKSPACE_ID)
    .run()
  f.controls.runner = { state: 'none' }
  const pending = await f.start({}, f.ownerUser)
  if (pending.state !== 'pending') throw new Error('Expected a change.')
  await f.advanceTo('runner')
  expect(f.resumed).toEqual([WORKSPACE_ID])
  await f.coordinator.advance()
  expect(await f.active()).toMatchObject({ phase: 'runner' })
  f.controls.runner = { state: 'hello', canMove: false }
  await f.finish()
  await expect(f.result(pending.changeId, f.ownerUser)).rejects.toMatchObject({
    status: 409,
    code: 'workspace_software_outdated',
    message: 'Restart the cloud computer, then try again.',
  })
  expect(f.boat.commandRequests.filter(({ detached }) => detached)).toEqual([])
  expect(
    (await readWorkspace(f.env.DB, f.org.id, WORKSPACE_ID)).repositoryId,
  ).toBe('repo')
})

it('ends a change whose runner does not say hello in time', async () => {
  const f = await repositoryChangeFixture(harness)
  f.controls.runner = { state: 'none' }
  const pending = await f.start()
  if (pending.state !== 'pending') throw new Error('Expected a change.')
  await f.advanceTo('runner')
  await f.coordinator.advance()
  f.later(3 * 60 * 1_000)
  await f.finish()
  await expect(f.result(pending.changeId)).rejects.toThrow(
    "The cloud computer isn't ready. Try again.",
  )
})
