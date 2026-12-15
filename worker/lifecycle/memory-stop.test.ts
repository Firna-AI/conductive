import { expect, it } from 'vitest'

import { setupBackendTests } from './backend-test-hooks'
import { IDLE_MS } from './durable-types'
import { keepsSandboxMemory, markSandboxMemory } from './memory-data'
import { FLUSH_COMMAND } from './memory-stop'
import { readyWorkspace } from './software-restart.test-support'
import { stopWorkspaceSandbox } from './workspace-actions'
import {
  actionContext,
  instaboxWorkspace,
  reportService,
  serviceRecords,
} from './memory-stop.test-support'

const fixtureForTest = setupBackendTests()

it('stops with memory at the idle alarm, and keeps each service and its record', async () => {
  const fixture = fixtureForTest()
  const { server, workspaceId, lifecycle } = await instaboxWorkspace(fixture)
  const services = await reportService(fixture, workspaceId)
  expect(services).not.toEqual([])
  const state = await lifecycle()
  if (!state) throw new Error('The lifecycle is missing.')

  await fixture.advanceTo(state.lastActivityAt + IDLE_MS, workspaceId)
  expect(await lifecycle()).toMatchObject({ state: 'stopped' })
  expect(server.guest.commands).toEqual([FLUSH_COMMAND])
  expect(server.machines.get('sandbox-one')?.state).toBe('suspended')
  expect(await keepsSandboxMemory(fixture.runtime.env.DB, workspaceId)).toBe(
    true,
  )
  expect(await serviceRecords(fixture, workspaceId)).toEqual(services)
})

it('stops cold at Restart, ending each service and the memory of the last stop', async () => {
  const fixture = fixtureForTest()
  const { server, workspaceId, restart, start } =
    await instaboxWorkspace(fixture)
  const db = fixture.runtime.env.DB
  expect(await reportService(fixture, workspaceId)).not.toEqual([])
  // Each start on a provider that keeps memory marks it at its ready machine.
  await markSandboxMemory(db, workspaceId, fixture.runtime.dependencies.now())

  await restart()
  // The first round of the start after Restart runs its cold stop.
  await start.advance()
  expect(server.machines.get('sandbox-one')?.state).toBe('stopped')
  expect(server.guest.commands).not.toContain(FLUSH_COMMAND)
  expect(await keepsSandboxMemory(db, workspaceId)).toBe(false)
  expect(await serviceRecords(fixture, workspaceId)).toEqual([])
})

it('flushes the disk and keeps memory at an idle stop on a provider that keeps memory', async () => {
  const fixture = fixtureForTest()
  const { server, workspaceId } = await instaboxWorkspace(fixture)
  const db = fixture.runtime.env.DB

  await expect(
    stopWorkspaceSandbox(actionContext(fixture, workspaceId), 'memory'),
  ).resolves.toBe('stopped')
  expect(server.guest.commands).toEqual([FLUSH_COMMAND])
  expect(server.machines.get('sandbox-one')?.state).toBe('suspended')
  expect(await keepsSandboxMemory(db, workspaceId)).toBe(true)

  const machine = server.machines.get('sandbox-one')
  if (!machine) throw new Error('Missing fake machine.')
  Object.assign(machine, { state: 'running', ready: true })
  await expect(
    stopWorkspaceSandbox(actionContext(fixture, workspaceId), 'cold'),
  ).resolves.toBe('stopped')
  expect(machine.state).toBe('stopped')
  expect(server.guest.commands).toEqual([FLUSH_COMMAND])
  expect(await keepsSandboxMemory(db, workspaceId)).toBe(false)
})

it('stops a Boat sandbox cold at an idle stop, because Boat keeps no memory', async () => {
  const fixture = fixtureForTest()
  const { workspaceId } = await readyWorkspace(fixture)
  await expect(
    stopWorkspaceSandbox(actionContext(fixture, workspaceId), 'memory'),
  ).resolves.toBe('stopped')
  expect(fixture.boat.stopIds).toEqual(['bx_1'])
  expect(await keepsSandboxMemory(fixture.runtime.env.DB, workspaceId)).toBe(
    false,
  )
})
