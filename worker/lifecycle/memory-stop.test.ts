import { expect, it } from 'vitest'

import { setupBackendTests } from './backend-test-hooks'
import { keepsSandboxMemory } from './memory-data'
import { FLUSH_COMMAND } from './memory-stop'
import { readyWorkspace } from './software-restart.test-support'
import { stopWorkspaceSandbox } from './workspace-actions'
import { actionContext, instaboxWorkspace } from './memory-stop.test-support'

const fixtureForTest = setupBackendTests()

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
