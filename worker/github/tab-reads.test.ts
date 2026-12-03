import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { githubPaths } from '../../src/shared/github'
import {
  branch,
  seedTargetSessions,
} from '../chat/target-change-notes.test-support'
import { BASE_CHANGE_JOB_KEY } from '../lifecycle/base-change-job'
import { TEST_TIME } from '../test-support/harness'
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

/** The GitHub requests and token requests of `run`. */
async function costOf(run: () => Promise<unknown>) {
  const requests = harness.api.requests.length
  const tokens = harness.tokens.length
  await run()
  return {
    requests: harness.api.requests.length - requests,
    tokens: harness.tokens.length - tokens,
    stacks: harness.api.requests
      .slice(requests)
      .filter((request) => new URL(request.url).pathname.endsWith('/stacks'))
      .length,
  }
}

it('reads GitHub once for the banner and the checks of one load', async () => {
  const { orgId, session } = await harness.seed()
  const banner = githubPaths.banner(orgId, 'workspace-1')
  const checks = githubPaths.checks(orgId, 'workspace-1')
  const one = await costOf(() => harness.read(banner, session))

  let replies: Response[] = []
  const load = await costOf(async () => {
    replies = await Promise.all([
      harness.read(banner, session),
      harness.read(checks, session),
    ])
  })

  expect(one.stacks).toBe(1)
  expect(load).toEqual(one)
  expect(replies.map((reply) => reply.status)).toEqual([200, 200])
  expect(await replies[0].json()).toMatchObject({
    banner: { branch: 'changes', state: 'ready-to-merge' },
  })
  expect(await replies[1].json()).toMatchObject({ state: 'available' })
})

it('keeps a read without a member apart from a tab read', async () => {
  const { orgId, session, workspace } = await harness.seed()
  const banner = githubPaths.banner(orgId, 'workspace-1')
  const one = await costOf(() => harness.read(banner, session))

  const both = await costOf(() =>
    Promise.all([
      harness.read(banner, session),
      harness.refresh(workspace, {}),
    ]),
  )

  expect(both).toMatchObject({ requests: 3, stacks: 1 })
  expect(one).toMatchObject({ requests: 2, stacks: 1 })
})

it('reads again after a shared read ends', async () => {
  const { orgId, session } = await harness.seed()
  const banner = githubPaths.banner(orgId, 'workspace-1')
  const one = await costOf(() => harness.read(banner, session))

  const again = await costOf(() => harness.read(banner, session))

  expect(again).toEqual(one)
})

it('keeps the archived workspace target and chat history when a tab reads a new pull request base', async () => {
  const { actor, notes, orgId, session, target, workspaceId } =
    await seedTargetSessions(harness)
  await harness.env.DB.prepare(
    "UPDATE workspaces SET state = 'archived', archived_at = ? WHERE id = ?",
  )
    .bind(TEST_TIME, workspaceId)
    .run()
  harness.api.pulls[2].baseRefName = branch

  const response = await harness.read(
    githubPaths.banner(orgId, workspaceId),
    session,
  )
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({
    banner: { baseBranch: branch, pullRequest: { number: 2 } },
  })
  expect(await target()).toBeNull()
  expect(await notes()).toEqual([])
  expect(await actor.api.storage.get(BASE_CHANGE_JOB_KEY)).toBeUndefined()
})
