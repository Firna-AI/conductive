import { afterEach, beforeAll, expect, it } from 'vitest'
import { workspacePaths } from '../../src/shared/workspaces'
import { sessionsPath, sessionPaths } from '../../src/shared/sessions'
import { closeSockets } from '../chat/adapter-sockets.test-support'
import { record, string } from '../chat/inputs'
import { outerWorkerBundle } from '../chat/integration/outer-runtime.test-support'
import {
  OUTER_ORG,
  OUTER_WORKSPACE,
} from '../chat/integration/outer-seed.test-support'
import { DEVICE_TEST_NOW } from '../devices/clock.test-support'
import { markSandboxMemory } from '../lifecycle/memory-data'
import { RESTART_COMMAND } from '../lifecycle/software-restart'
import {
  restart,
  servicesFixture,
  snapshot,
  type ServicesFixture,
} from './fixture.test-support'

let bundle: string
let fixture: ServicesFixture | undefined
beforeAll(async () => {
  bundle = await outerWorkerBundle('worker/features/entry.test-support.ts')
})
afterEach(async () => {
  await fixture?.dispose()
})

async function savedCatalogue(active: ServicesFixture) {
  return [...(await active.state())].filter(([key]) =>
    key.startsWith('services:v1:catalogue'),
  )
}

it('ends each service and its pending control at the cold stop of a header Restart', async () => {
  const active = (fixture = await servicesFixture(bundle))
  const runner = await active.connect()
  runner.document('services.report.part', 'report', snapshot)
  await runner.fence()
  expect(await savedCatalogue(active)).not.toEqual([])
  const control = active.post(active.paths.control, restart)
  expect(record(await runner.inbox.next()).type).toBe('services.control')
  const header = await active.post(
    workspacePaths.restart(OUTER_ORG, OUTER_WORKSPACE),
    {},
  )
  expect(header.status).toBe(200)
  await active.actor().advanceStartAlarm()
  expect(await (await control).json()).toEqual({
    request: restart,
    outcome: { state: 'computer_stopped' },
  })
  await runner.closed
  expect(await savedCatalogue(active)).toEqual([])
  expect(active.boat.stopIds).toEqual(['bx_services'])
})

it('keeps service storage through the automatic software restart', async () => {
  const active = (fixture = await servicesFixture(bundle))
  const runner = await active.connect()
  runner.document('services.report.part', 'report', snapshot)
  await runner.fence()
  await runner.emit({ type: 'runner.ready' })
  const current = await savedCatalogue(active)
  const choice = { agent: 'claude', model: 'test-claude', effort: 'high' }
  const created = await active.post(sessionsPath(OUTER_ORG, OUTER_WORKSPACE), {
    choice,
  })
  expect(created.status).toBe(201)
  const sessionId = string(record(record(await created.json()).session).id)
  await closeSockets(runner.socket)
  const sent = await active.post(
    sessionPaths.messages(OUTER_ORG, OUTER_WORKSPACE, sessionId),
    {
      id: 'automatic-wait',
      text: 'Wait for the runner.',
      choice,
      attachmentIds: [],
    },
  )
  expect(sent.status).toBe(202)
  await active.actor().advanceStartAlarm(DEVICE_TEST_NOW + 180_000)
  expect(
    active.boat.commands.filter((command) => command === RESTART_COMMAND),
  ).toHaveLength(1)
  expect(await savedCatalogue(active)).toEqual(current)
})

it('keeps each service and its record through a stop that keeps memory', async () => {
  const active = (fixture = await servicesFixture(bundle))
  const runner = await active.connect()
  runner.document('services.report.part', 'report', snapshot)
  await runner.fence()
  const before = await savedCatalogue(active)
  expect(before).not.toEqual([])
  await markSandboxMemory(active.env.DB, OUTER_WORKSPACE, Date.now())
  await active.actor().lifecycleStopped()
  await runner.closed
  expect(await savedCatalogue(active)).toEqual(before)
})
