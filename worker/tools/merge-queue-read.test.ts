import { beforeAll, expect, it, onTestFinished } from 'vitest'

import {
  OTHER_WORKSPACE,
  OUTER_ORG,
  OUTER_REPOSITORY,
  OUTER_WORKSPACE,
} from '../chat/integration/outer-seed.test-support'
import { workspaceLink } from '../data/workspace-link'
import { storeWorkspaceToken } from '../lifecycle/tokens'
import { queueId } from '../merge-queue/contracts'
import {
  FOREIGN,
  PARALLEL,
  queueBundle,
  queueFixture,
} from '../merge-queue/queue.test-support'
import { listQueues } from './merge-queue.test-support'

let bundle: string
beforeAll(async () => {
  bundle = await queueBundle()
})

it('lists stored queue entries in place order without a turn or GitHub access', async () => {
  const f = await queueFixture(bundle)
  onTestFinished(f.dispose)
  expect((await f.change('POST', OTHER_WORKSPACE)).status).toBe(204)
  expect((await f.change('POST', PARALLEL)).status).toBe(204)
  expect(
    (
      await f.change('PUT', OUTER_WORKSPACE, {
        body: { beforeWorkspaceId: null },
      })
    ).status,
  ).toBe(204)
  await f.db.batch([
    f.db.prepare("UPDATE workspaces SET name = '' WHERE id = ?").bind(PARALLEL),
    f.db
      .prepare(
        "UPDATE merge_queue_entries SET state = 'waiting', wait_reason = 'lower-layer', blocking_pull_number = 4 WHERE workspace_id = ?",
      )
      .bind(OUTER_WORKSPACE),
  ])
  const outboundBeforeRead = f.requests.length

  const response = await listQueues(f)
  expect(response.status).toBe(200)
  const body: unknown = await response.json()
  expect(body).toEqual({
    queues: [
      {
        repository: {
          id: OUTER_REPOSITORY,
          fullName: 'Codertocat/Hello-World',
          defaultBranch: 'main',
        },
        entries: [
          {
            place: 1,
            unitId: expect.any(String),
            state: 'queued',
            pullNumber: 4,
            workspace: {
              id: PARALLEL,
              number: 3,
              name: null,
              branch: 'parallel',
              link: workspaceLink(f.env.APP_ORIGIN, OUTER_ORG, PARALLEL),
            },
            removal: { base: 'main', above: [] },
          },
          {
            place: 2,
            unitId: expect.any(String),
            state: 'waiting',
            pullNumber: 2,
            workspace: {
              id: OUTER_WORKSPACE,
              number: 1,
              name: OUTER_WORKSPACE,
              branch: 'changes',
              link: workspaceLink(f.env.APP_ORIGIN, OUTER_ORG, OUTER_WORKSPACE),
            },
            wait: 'lower-layer',
            blockedByPullNumber: 4,
            removal: {
              base: 'main',
              above: [{ workspaceId: OTHER_WORKSPACE, pullNumber: 3 }],
            },
          },
          {
            place: 3,
            unitId: expect.any(String),
            state: 'queued',
            pullNumber: 3,
            workspace: {
              id: OTHER_WORKSPACE,
              number: 2,
              name: OTHER_WORKSPACE,
              branch: 'layer-two',
              link: workspaceLink(f.env.APP_ORIGIN, OUTER_ORG, OTHER_WORKSPACE),
            },
            removal: { base: 'changes', above: [] },
          },
        ],
      },
    ],
  })
  const matching = await listQueues(f, OUTER_REPOSITORY)
  expect(matching.status).toBe(200)
  expect(await matching.json()).toEqual(body)
  const unmatched = await listQueues(f, 'unknown-repository')
  expect(unmatched.status).toBe(200)
  expect(await unmatched.json()).toEqual({ queues: [] })

  await f.db
    .prepare(
      "UPDATE workspaces SET state = 'archived', archived_at = 1 WHERE id = ?",
    )
    .bind(OTHER_WORKSPACE)
    .run()
  const beforeLeave = await listQueues(f)
  expect(beforeLeave.status).toBe(200)
  expect(await beforeLeave.json()).toMatchObject({
    queues: [
      {
        entries: [
          { place: 1, workspace: { id: PARALLEL } },
          {
            place: 2,
            workspace: { id: OUTER_WORKSPACE },
            removal: {
              above: [{ workspaceId: OTHER_WORKSPACE, pullNumber: 3 }],
            },
          },
        ],
      },
    ],
  })
  expect(f.requests).toHaveLength(outboundBeforeRead)
})

it('lists only the calling org entries when both orgs store the same GitHub repository', async () => {
  const f = await queueFixture(bundle)
  onTestFinished(f.dispose)
  expect((await f.change('POST', OUTER_WORKSPACE)).status).toBe(204)
  const foreignOrg = 'other-org'
  const foreignRepository = 'foreign-repo'
  const foreignToken = 'foreign-queue-tool-token'
  const foreignQueue = queueId({ ...f.scope, orgId: foreignOrg })
  await f.db.batch([
    f.db
      .prepare(
        `INSERT INTO merge_queues
          (id, org_id, repository_id, github_repository_id, trunk, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'main', 1, 1)`,
      )
      .bind(
        foreignQueue,
        foreignOrg,
        foreignRepository,
        f.scope.githubRepositoryId,
      ),
    f.db
      .prepare(
        `INSERT INTO merge_queue_entries
          (workspace_id, queue_id, branch, pull_number, queuer_user_id,
           place, unit_id, state, queued_at, step_at)
         VALUES (?, ?, 'parallel', 4, 'outsider', 1, 'foreign-unit', 'queued', 1, 1)`,
      )
      .bind(FOREIGN, foreignQueue),
  ])
  await storeWorkspaceToken(f.env, FOREIGN, foreignToken, 1)

  const own = await listQueues(f)
  expect(own.status).toBe(200)
  expect(await own.json()).toMatchObject({
    queues: [
      {
        repository: { id: OUTER_REPOSITORY },
        entries: [{ pullNumber: 2, workspace: { id: OUTER_WORKSPACE } }],
      },
    ],
  })
  const foreign = await listQueues(f, undefined, foreignToken)
  expect(foreign.status).toBe(200)
  expect(await foreign.json()).toMatchObject({
    queues: [
      {
        repository: { id: foreignRepository },
        entries: [{ pullNumber: 4, workspace: { id: FOREIGN } }],
      },
    ],
  })
  const crossOrg = await listQueues(f, foreignRepository)
  expect(crossOrg.status).toBe(200)
  expect(await crossOrg.json()).toEqual({ queues: [] })
})
