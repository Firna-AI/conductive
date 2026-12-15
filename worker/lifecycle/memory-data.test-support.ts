import { API_PATHS, type User } from '../../src/shared/api'
import { seedWorkspace } from '../test-support/d1-seeds'
import { TEST_TIME, type TestHarness } from '../test-support/harness'
import { storeWorkspaceToken } from './tokens'

export interface MemoryOwner {
  org: { id: string }
  user: User
}

/** A new org with its signed-in user and one repository. */
export async function memoryOwner(harness: TestHarness): Promise<MemoryOwner> {
  const session = await harness.login()
  const org = await harness.createOrg(session)
  const response = await harness.request(API_PATHS.session, session)
  const { user } = await response.json<{ user: User }>()
  await harness.env.DB.prepare(
    'INSERT INTO repositories (id, org_id, github_repository_id, full_name, default_branch) VALUES (?, ?, ?, ?, ?)',
  )
    .bind('repository-one', org.id, 1, 'example/repository', 'main')
    .run()
  return { org, user }
}

/** A workspace of the org with its runtime row and a live token from TEST_TIME. */
export async function memoryWorkspace(
  harness: TestHarness,
  owner: MemoryOwner,
  id = 'memory-workspace',
): Promise<string> {
  const db = harness.env.DB
  await db.batch([
    seedWorkspace(db, {
      id,
      orgId: owner.org.id,
      repositoryId: 'repository-one',
      ownerUserId: owner.user.id,
      name: 'Lisbon',
      branch: `octocat/${id}`,
      createdAt: TEST_TIME,
      updatedAt: TEST_TIME,
    }),
    db
      .prepare(
        `INSERT INTO workspace_runtime (workspace_id, org_id, created_by_user_id, session_id, first_turn_id, agent, model, effort, first_message_id)
         VALUES (?, ?, ?, 'first-session', 'first-turn', 'claude', 'test-claude', 'high', ?)`,
      )
      .bind(id, owner.org.id, owner.user.id, `first-message-${id}`),
  ])
  await storeWorkspaceToken(harness.env, id, `token-${id}`, TEST_TIME)
  return id
}
