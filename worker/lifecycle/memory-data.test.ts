import { afterAll, beforeAll, expect, it } from 'vitest'

import { API_PATHS, type User } from '../../src/shared/api'
import { markOrgDeleted } from '../members/deletion-data'
import { encrypt } from '../security/crypto'
import {
  createHarness,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'
import { seedWorkspace } from '../test-support/d1-seeds'
import {
  clearSandboxMemory,
  keepsSandboxMemory,
  markSandboxMemory,
} from './memory-data'
import { runningOutputSecrets } from './output-secrets'
import { orgEnvironmentContext } from './settings-data'
import { recordRunningEnvironment } from './start-environment'
import { revokeWorkspaceToken, storeWorkspaceToken } from './tokens'

let harness: TestHarness
let org: { id: string }
let user: User
let number = 0
beforeAll(async () => {
  harness = await createHarness()
  const session = await harness.login()
  org = await harness.createOrg(session)
  const response = await harness.request(API_PATHS.session, session)
  user = (await response.json<{ user: User }>()).user
  await harness.env.DB.prepare(
    'INSERT INTO repositories (id, org_id, github_repository_id, full_name, default_branch) VALUES (?, ?, ?, ?, ?)',
  )
    .bind('repository-one', org.id, 1, 'example/repository', 'main')
    .run()
})
afterAll(async () => {
  await harness.dispose()
})

/** A workspace of the org with its runtime row and a live token from TEST_TIME. */
async function workspace(): Promise<string> {
  const id = `memory-workspace-${++number}`
  const db = harness.env.DB
  await db.batch([
    seedWorkspace(db, {
      id,
      orgId: org.id,
      repositoryId: 'repository-one',
      ownerUserId: user.id,
      name: 'Lisbon',
      branch: `octocat/lisbon-${number}`,
      createdAt: TEST_TIME,
      updatedAt: TEST_TIME,
    }),
    db
      .prepare(
        `INSERT INTO workspace_runtime (workspace_id, org_id, created_by_user_id, session_id, first_turn_id, agent, model, effort, first_message_id)
         VALUES (?, ?, ?, 'first-session', 'first-turn', 'claude', 'test-claude', 'high', ?)`,
      )
      .bind(id, org.id, user.id, `first-message-${number}`),
  ])
  await storeWorkspaceToken(harness.env, id, `token-${number}`, TEST_TIME)
  return id
}

it('keeps the memory of a stop only while the token from before it stays live', async () => {
  const db = harness.env.DB
  const id = await workspace()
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
  const id = await workspace()
  const start = async (value: string, mode: 'cold' | 'memory') =>
    recordRunningEnvironment(
      db,
      id,
      await encrypt(
        JSON.stringify({ KEY: { value, secret: true } }),
        orgEnvironmentContext(org.id),
        harness.env.BOAT_KEY_ENCRYPTION_KEY,
      ),
      mode,
    )
  const secrets = () => runningOutputSecrets(harness.env, { id, orgId: org.id })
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
  const id = await workspace()
  await markSandboxMemory(db, id, TEST_TIME + 10)
  expect(await markOrgDeleted(db, org.id, user.id, TEST_TIME + 20)).toBe(true)
  expect(await keepsSandboxMemory(db, id)).toBe(false)
})
