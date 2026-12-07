import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { workspaceEventsPath } from '../../src/shared/events'
import { recordedPullRequest } from '../github/recorded-test-webhooks'
import { TARGET_PUBLICATION_KEY } from '../github/target-publication'
import {
  createGitHubHarness,
  type GitHubTestHarness,
} from '../github/test-harness'
import { BASE_CHANGE_JOB_KEY } from '../lifecycle/base-change-job'
import { orgEnvironmentContext } from '../lifecycle/settings-data'
import { queueId } from '../merge-queue/contracts'
import { encrypt } from '../security/crypto'
import { saveGitHubTokens } from '../security/github-tokens'
import { TEST_ORIGIN, TEST_TIME } from '../test-support/harness'
import { nativeChatTransport } from './native-transport.test-support'
import {
  branch,
  pullUrl,
  seedTargetSessions,
} from './target-change-notes.test-support'

let harness: GitHubTestHarness
beforeAll(async () => {
  harness = await createGitHubHarness()
})
beforeEach(async () => {
  await harness.reset()
})
afterAll(async () => {
  await harness.base.dispose()
})

it('keeps one call note per session through a repeat and a fresh pull request read', async () => {
  const f = await seedTargetSessions(harness)
  const { throughEventNumber } = await f.actor.api.controls.history(
    f.workspaceId,
  )
  const transport = nativeChatTransport(f.actor)
  await saveGitHubTokens(
    harness.env,
    f.userId,
    {
      accessToken: 'retarget-member',
      refreshToken: null,
      expiresAt: null,
      refreshExpiresAt: null,
    },
    TEST_TIME,
  )
  const retarget = () =>
    f.actor.rpc.retargetWorkspace({
      kind: 'retarget',
      orgId: f.orgId,
      workspaceId: f.workspaceId,
      baseBranch: branch,
      senderUserId: f.userId,
      callerWorkspaceId: f.workspaceId,
      callerSessionId: f.open.id,
    })
  expect(await retarget()).toMatchObject({ ok: true })
  expect(await f.target()).toBe(branch)
  const notes = await f.notes()
  const link = `${TEST_ORIGIN}/orgs/${f.orgId}/workspaces/${f.workspaceId}/sessions/${f.open.id}`
  expect(notes.map(({ event }) => event)).toEqual(
    [f.closed.id, f.open.id].map((sessionId) => ({
      type: 'workspace.target-changed',
      sessionId,
      noteId: expect.any(String),
      baseBranch: branch,
      source: {
        kind: 'call',
        member: {
          id: f.userId,
          githubLogin: 'octocat',
          displayName: 'Octocat',
          avatarUrl: null,
        },
        session: { id: f.open.id, workspaceId: f.workspaceId, link },
      },
    })),
  )
  expect(await retarget()).toEqual({ ok: true, value: {} })
  await harness.refresh(f.workspace, {})
  expect(await f.notes()).toEqual(notes)
  const reconnected = await transport.tab(
    new Request(
      `${TEST_ORIGIN}${workspaceEventsPath(f.orgId, f.workspaceId, throughEventNumber)}`,
      { headers: { Cookie: f.session, Origin: TEST_ORIGIN } },
    ),
  )
  expect(
    reconnected.messages.flatMap((message) =>
      message.type === 'history'
        ? message.history.events.filter(
            ({ event }) => event.type === 'workspace.target-changed',
          )
        : [],
    ),
  ).toEqual(notes)
  await reconnected.close()

  const line = `_Octocat changed the target branch to \`${branch}\` in <${link}>_`
  expect((await f.transcript(f.closed.id)).split(line)).toHaveLength(2)
  const agent = await f.actor.rpc.readAgentSession(
    f.orgId,
    f.workspaceId,
    f.closed.id,
    { detail: 'full' },
    TEST_ORIGIN,
  )
  expect(agent).toMatchObject({ ok: true })
  expect(JSON.stringify(agent)).not.toContain('changed the target branch')
})

it('recovers a GitHub note after a failed move commit and copies D1 without adding it again', async () => {
  const f = await seedTargetSessions(harness)
  const db = harness.env.DB
  const ciphertext = await encrypt(
    JSON.stringify({ DUMMY: 'fixture-secret' }),
    orgEnvironmentContext(f.orgId),
    harness.env.BOAT_KEY_ENCRYPTION_KEY,
  )
  await db
    .prepare(
      `INSERT INTO workspace_runtime
        (workspace_id, org_id, created_by_user_id, session_id, first_turn_id,
         environment_ciphertext, agent, model, effort, first_message_id)
       VALUES (?, ?, ?, ?, 'unused', ?, 'claude', 'test', 'high', 'unused')`,
    )
    .bind(f.workspaceId, f.orgId, f.userId, f.open.id, ciphertext)
    .run()
  const edit = { ...recordedPullRequest, action: 'edited' }
  harness.api.pulls[2].baseRefName = branch
  await f.actor.configure({
    environment: f.environment,
    hooks: {
      beforeCommit: async (commit) => {
        if (commit.writes.includes(BASE_CHANGE_JOB_KEY))
          throw new Error('Injected target move commit failure.')
      },
    },
  })
  const webhook = (deliveryId = 'changed-base') =>
    harness.webhook('pull_request', edit, deliveryId)
  expect((await webhook()).status).toBe(500)
  expect(await f.target()).toBe(branch)
  expect(await f.notes()).toEqual([])
  expect(await f.actor.api.github.stored()).toBeUndefined()
  expect(await f.actor.api.storage.get(TARGET_PUBLICATION_KEY)).toMatchObject({
    move: { target: branch },
  })
  await f.actor.configure({ environment: f.environment })
  await f.actor.restart()
  await db
    .prepare(
      `CREATE TRIGGER refuse_summary BEFORE UPDATE OF github_summary ON workspaces
       BEGIN SELECT RAISE(ABORT, 'Injected GitHub summary copy failure.'); END`,
    )
    .run()
  expect((await webhook()).status).toBe(500)
  expect(await f.actor.api.github.stored()).toMatchObject({
    banner: { baseBranch: branch },
  })
  const notes = await f.notes()
  expect(notes.map(({ event }) => event)).toEqual(
    [f.closed.id, f.open.id].map((sessionId) => ({
      type: 'workspace.target-changed',
      sessionId,
      noteId: expect.any(String),
      baseBranch: branch,
      displayBaseBranch: 'release/[redacted]',
      source: { kind: 'github', pullRequest: { number: 2, url: pullUrl } },
    })),
  )
  await db.prepare('DROP TRIGGER refuse_summary').run()
  expect((await webhook()).status).toBe(204)
  expect((await webhook('new-read-same-base')).status).toBe(204)
  expect(await f.notes()).toEqual(notes)
  const inspection = await harness.inspect(f.workspaceId)
  const published = inspection.published.filter(
    ({ event }) => event.type === 'workspace.target-changed',
  )
  expect(new Set(published.map(({ eventNumber }) => eventNumber))).toEqual(
    new Set(notes.map(({ eventNumber }) => eventNumber)),
  )
  const transcript = await f.transcript(f.open.id)
  expect(
    transcript.split(
      `_The target branch changed to \`release/[redacted]\` on [pull request #2](<${pullUrl}>)_`,
    ),
  ).toHaveLength(2)
  expect(transcript).not.toContain('fixture-secret')
})

it('leaves target notes to the unqueued paths while the merge queue owns the base', async () => {
  const f = await seedTargetSessions(harness)
  const scope = { orgId: f.orgId, githubRepositoryId: f.workspace.repositoryId }
  const id = queueId(scope)
  const db = harness.env.DB
  await db.batch([
    db
      .prepare(
        `INSERT INTO workspace_runtime
      (workspace_id, org_id, created_by_user_id, session_id, first_turn_id,
       agent, model, effort, first_message_id)
      VALUES (?, ?, ?, ?, 'unused', 'claude', 'test', 'high', 'unused')`,
      )
      .bind(f.workspaceId, f.orgId, f.userId, f.open.id),
    db
      .prepare(
        `INSERT INTO merge_queues
      (id, org_id, repository_id, github_repository_id, trunk, created_at, updated_at)
      SELECT ?, w.org_id, w.repository_id, ?, 'main', ?, ? FROM workspaces w WHERE w.id = ?`,
      )
      .bind(id, scope.githubRepositoryId, TEST_TIME, TEST_TIME, f.workspaceId),
    db
      .prepare(
        `INSERT INTO merge_queue_entries
      (workspace_id, queue_id, branch, pull_number, queuer_user_id, place, unit_id, state, queued_at, step_at)
      VALUES (?, ?, ?, 2, ?, 1, 'unit-1', 'queued', ?, ?)`,
      )
      .bind(
        f.workspaceId,
        id,
        f.workspace.branch,
        f.userId,
        TEST_TIME,
        TEST_TIME,
      ),
  ])
  harness.api.pulls[2].baseRefName = branch
  expect(await harness.refresh(f.workspace, {})).toMatchObject({
    banner: { baseBranch: 'main' },
    pullBaseBranch: branch,
  })
  expect(await f.target()).toBeNull()
  expect(await f.notes()).toEqual([])
  expect(await f.actor.rpc.saveMergeQueueBase(f.workspace, branch)).toEqual({
    ok: true,
    value: true,
  })
  expect(await f.target()).toBe(branch)
  expect(await f.notes()).toEqual([])
})
