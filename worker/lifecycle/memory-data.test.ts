import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { markOrgDeleted } from '../members/deletion-data'
import { encrypt } from '../security/crypto'
import {
  createHarness,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'
import {
  clearSandboxMemory,
  keepsSandboxMemory,
  markSandboxMemory,
} from './memory-data'
import {
  memoryOwner,
  memoryWorkspace,
  type MemoryOwner,
} from './memory-data.test-support'
import { runningOutputSecrets } from './output-secrets'
import { orgEnvironmentContext } from './settings-data'
import { recordRunningEnvironment } from './start-environment'
import { revokeWorkspaceToken, storeWorkspaceToken } from './tokens'

let harness: TestHarness
let owner: MemoryOwner
beforeAll(async () => {
  harness = await createHarness()
})
// Each test owns its org, because a test can delete it.
beforeEach(async () => {
  await harness.reset()
  owner = await memoryOwner(harness)
})
afterAll(async () => {
  await harness.dispose()
})

it('keeps the memory of a stop only while the token from before it stays live', async () => {
  const db = harness.env.DB
  const id = await memoryWorkspace(harness, owner)
  expect(await keepsSandboxMemory(db, id)).toBe(false)
  await markSandboxMemory(db, id, TEST_TIME + 10)
  expect(await keepsSandboxMemory(db, id)).toBe(true)
  await clearSandboxMemory(db, id)
  expect(await keepsSandboxMemory(db, id)).toBe(false)
  await markSandboxMemory(db, id, TEST_TIME + 20)
  await revokeWorkspaceToken(db, id, TEST_TIME + 30)
  expect(await keepsSandboxMemory(db, id)).toBe(false)
  await storeWorkspaceToken(harness.env, id, 'renewed', TEST_TIME + 40)
  expect(await keepsSandboxMemory(db, id)).toBe(false)
  await markSandboxMemory(db, id, TEST_TIME + 50)
  expect(await keepsSandboxMemory(db, id)).toBe(true)
})

it('hides the secret values of every start since the last cold boot', async () => {
  const db = harness.env.DB
  const id = await memoryWorkspace(harness, owner)
  const start = async (value: string, mode: 'cold' | 'memory') =>
    recordRunningEnvironment(
      db,
      id,
      await encrypt(
        JSON.stringify({ KEY: { value, secret: true } }),
        orgEnvironmentContext(owner.org.id),
        harness.env.BOAT_KEY_ENCRYPTION_KEY,
      ),
      mode,
    )
  const secrets = () =>
    runningOutputSecrets(harness.env, { id, orgId: owner.org.id })
  await start('first-secret', 'cold')
  expect(await secrets()).toEqual(['first-secret'])
  await start('second-secret', 'memory')
  expect((await secrets()).toSorted()).toEqual([
    'first-secret',
    'second-secret',
  ])
  await start('third-secret', 'cold')
  expect(await secrets()).toEqual(['third-secret'])
})

it('drops the memory of each sandbox of an org at its deletion', async () => {
  const db = harness.env.DB
  const id = await memoryWorkspace(harness, owner)
  await markSandboxMemory(db, id, TEST_TIME + 10)
  expect(
    await markOrgDeleted(db, owner.org.id, owner.user.id, TEST_TIME + 20),
  ).toBe(true)
  expect(await keepsSandboxMemory(db, id)).toBe(false)
})
