import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import {
  branch,
  pullUrl,
  seedTargetSessions,
} from '../chat/target-change-notes.test-support'
import { BASE_CHANGE_JOB_KEY } from '../lifecycle/base-change-job'
import { TEST_TIME } from '../test-support/harness'
import { HEAD_SHA, passedRun } from './fake-pull'
import {
  recordedPullRequest,
  recordedPush,
  recordedStatus,
} from './recorded-test-webhooks'
import { createGitHubHarness, type GitHubTestHarness } from './test-harness'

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

it('re-reads a non-default pull request base after its unchanged delivery commits', async () => {
  const { workspace } = await harness.seed()
  harness.api.branches.set('refs/heads/release', 'release-commit')
  harness.api.pulls[2].baseRefName = 'release'
  expect(
    (await harness.webhook('pull_request', recordedPullRequest, 'initial'))
      .status,
  ).toBe(204)
  const inspect = () => harness.inspect(workspace.id)
  const reads = harness.api.requests.length
  expect(
    (
      await harness.webhook(
        'push',
        { ...recordedPush, ref: 'refs/heads/release' },
        'release-push',
      )
    ).status,
  ).toBe(204)
  expect(harness.api.requests.length).toBeGreaterThan(reads)
  expect((await inspect()).events).toHaveLength(1)
  expect((await inspect()).published).toHaveLength(1)
  expect((await inspect()).scheduled).toEqual([
    {
      request: {
        workspace: { ...workspace, baseBranch: 'release' },
        signal: { retryAttempt: 1 },
      },
      delayMs: 1000,
    },
  ])
  expect(
    await harness.env.DB.prepare(
      'SELECT processed_at FROM github_webhook_deliveries WHERE delivery_id = ?',
    )
      .bind('release-push')
      .first('processed_at'),
  ).toBe(TEST_TIME)
  harness.api.pulls[2].mergeStateStatus = 'BEHIND'
  await expect(harness.runScheduled(workspace.id)).resolves.toMatchObject({
    banner: { state: 'blocked', baseBranch: 'release' },
  })
  expect((await inspect()).records.get('github:state')).toMatchObject({
    banner: { state: 'blocked', baseBranch: 'release' },
  })
  expect(
    (await inspect()).events.map((envelope) => envelope.eventNumber),
  ).toEqual([1, 2])
  expect((await inspect()).published).toEqual((await inspect()).events)
  expect((await inspect()).scheduled).toEqual([])
})

it('stores the new target and note while merge state is pending and retries the banner', async () => {
  const f = await seedTargetSessions(harness)
  const { workspace } = f
  expect(
    (await harness.webhook('pull_request', recordedPullRequest, 'initial'))
      .status,
  ).toBe(204)
  const inspect = () => harness.inspect(workspace.id)
  harness.api.pulls[2].baseRefName = branch
  harness.api.pulls[2].mergeStateStatus = 'UNKNOWN'
  expect(
    (await harness.webhook('status', recordedStatus, 'pending')).status,
  ).toBe(503)
  expect(await f.target()).toBe(branch)
  expect((await inspect()).records.get(BASE_CHANGE_JOB_KEY)).toMatchObject({
    target: branch,
    change: { from: 'main', to: branch },
  })
  const notes = await f.notes()
  expect(notes).toMatchObject(
    [f.closed.id, f.open.id].map((sessionId) => ({
      event: {
        type: 'workspace.target-changed',
        sessionId,
        baseBranch: branch,
        source: { kind: 'github', pullRequest: { number: 2, url: pullUrl } },
      },
    })),
  )
  expect((await inspect()).records.get('github:state')).toMatchObject({
    banner: { state: 'ready-to-merge', baseBranch: 'main' },
  })
  expect((await inspect()).scheduled).toHaveLength(1)
  await expect(harness.runScheduled(workspace.id)).rejects.toMatchObject({
    code: 'github_pending',
  })
  expect((await inspect()).events).toHaveLength(3)
  expect((await inspect()).scheduled).toEqual([
    {
      request: {
        workspace: { ...workspace, baseBranch: branch },
        signal: { retryAttempt: 2 },
      },
      delayMs: 1000,
    },
  ])
  harness.api.pulls[2].mergeStateStatus = 'BLOCKED'
  await expect(harness.runScheduled(workspace.id)).resolves.toMatchObject({
    banner: { state: 'blocked', baseBranch: branch },
  })
  expect((await inspect()).records.get('github:state')).toMatchObject({
    banner: { state: 'blocked', baseBranch: branch },
  })
  expect(
    (await inspect()).events.map((envelope) => envelope.eventNumber),
  ).toEqual([1, 2, 3, 4])
  expect(await f.notes()).toEqual(notes)
  expect((await inspect()).published).toEqual((await inspect()).events)
  expect((await inspect()).scheduled).toEqual([])
})

it('stores the live default while the banner is pending and reads it on a push', async () => {
  const f = await seedTargetSessions(harness)
  harness.api.pulls[2].baseRefName = branch
  await harness.refresh(f.workspace, {})
  expect(await f.target()).toBe(branch)

  harness.api.pulls[2].baseRefName = 'main'
  harness.api.pulls[2].mergeStateStatus = 'UNKNOWN'
  await expect(
    harness.refresh(f.workspace, { userId: f.userId }),
  ).rejects.toMatchObject({
    status: 503,
    code: 'github_pending',
  })
  expect(await f.target()).toBeNull()
  const { records } = await harness.inspect(f.workspaceId)
  expect(records.get(BASE_CHANGE_JOB_KEY)).toMatchObject({
    target: null,
    change: { from: branch, to: 'main' },
  })
  expect(records.get('github:state')).toMatchObject({
    banner: { state: 'ready-to-merge', baseBranch: branch },
  })
  const notes = await f.notes()
  expect(notes.map(({ event }) => event)).toMatchObject(
    [branch, branch, 'main', 'main'].map((baseBranch) => ({ baseBranch })),
  )
  await expect(
    harness.refresh(f.workspace, { pushBranch: 'main' }),
  ).rejects.toMatchObject({
    status: 503,
    code: 'github_pending',
  })
  expect(await f.notes()).toEqual(notes)
})

it('commits the new target and note when a later check page fails', async () => {
  const f = await seedTargetSessions(harness)
  harness.api.pulls[2].baseRefName = branch
  harness.api.pageSize = 1
  harness.api.checks.set(HEAD_SHA, [passedRun, { ...passedRun, id: 'second' }])
  harness.api.onRequest = async (operation) => {
    if (operation === 'BannerChecks')
      throw new Error('The next check page failed.')
  }

  await expect(harness.refresh(f.workspace, {})).rejects.toMatchObject({
    status: 502,
    code: 'github_unavailable',
  })
  expect(await f.target()).toBe(branch)
  const { records } = await harness.inspect(f.workspaceId)
  expect(records.get(BASE_CHANGE_JOB_KEY)).toMatchObject({ target: branch })
  expect(records.get('github:state')).toBeUndefined()
  expect(await f.notes()).toMatchObject([
    { event: { sessionId: f.closed.id, baseBranch: branch } },
    { event: { sessionId: f.open.id, baseBranch: branch } },
  ])
})

it('stops scheduling after three deferred reads when merge state stays unknown', async () => {
  const { workspace } = await harness.seed()
  harness.api.pulls[2].mergeable = 'UNKNOWN'
  expect(
    (await harness.webhook('status', recordedStatus, 'pending')).status,
  ).toBe(503)
  const inspect = () => harness.inspect(workspace.id)
  for (const retryAttempt of [1, 2, 3]) {
    expect((await inspect()).scheduled).toEqual([
      {
        request: { workspace, signal: { retryAttempt } },
        delayMs: 1000,
      },
    ])
    await expect(harness.runScheduled(workspace.id)).rejects.toMatchObject({
      status: 503,
      code: 'github_pending',
    })
  }
  expect((await inspect()).scheduled).toEqual([])
  expect((await inspect()).records.get('github:state')).toBeUndefined()
  expect((await inspect()).events).toEqual([])
  expect((await inspect()).published).toEqual([])
  expect(harness.tokens).toHaveLength(4)
})
