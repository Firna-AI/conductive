import { expect } from 'vitest'

import { requireFeatureResult } from '../features/result'
import { HEAD_SHA, passedRun } from '../github/fake-pull'
import { recordedPullRequest, recordedPush } from '../github/recorded-webhooks'
import { mergeFixture } from './merge.test-support'
import { queueWebhook } from './queue.test-support'
import {
  restackMessages,
  stopRunningTurn,
} from './restack-sessions.test-support'

export async function restackFixture(
  bundle: string,
  mode: 'single' | 'stack' = 'single',
) {
  const f = await mergeFixture(bundle, mode)
  f.api.checks.set(HEAD_SHA, [{ ...passedRun, conclusion: 'FAILURE' }])
  const webhook = async (event: string, delivery: string, payload: unknown) => {
    expect((await queueWebhook(f, event, delivery, payload)).status).toBe(204)
  }
  return {
    ...f,
    steps: () =>
      f.api.requests.filter((r) => {
        const path = new URL(r.url).pathname
        return (
          r.method === 'PATCH' ||
          (r.method === 'POST' && path.includes('/stacks'))
        )
      }),
    wake: async () => {
      requireFeatureResult(await f.queue.wakeMergeQueue(f.scope))
    },
    base: (workspaceId: string) =>
      f.db
        .prepare('SELECT base_branch FROM workspaces WHERE id = ?')
        .bind(workspaceId)
        .first<string>('base_branch'),
    edit: async (
      delivery: string,
      number: number,
      from: string,
      to: string,
    ) => {
      const pull = f.api.pulls[number]
      const payload = recordedPullRequest.pull_request
      await webhook('pull_request', delivery, {
        ...recordedPullRequest,
        action: 'edited',
        number,
        pull_request: {
          ...payload,
          number,
          head: {
            ...payload.head,
            ref: pull.headRefName,
            sha: pull.headRefOid,
          },
          base: {
            ...payload.base,
            ref: to,
            sha: f.api.branches.get(`refs/heads/${to}`),
          },
        },
        changes: {
          base: {
            ref: { from },
            sha: { from: f.api.branches.get(`refs/heads/${from}`) },
          },
        },
      })
    },
    push: (delivery: string, branch: string, before: string, after: string) =>
      webhook('push', delivery, {
        ...recordedPush,
        ref: `refs/heads/${branch}`,
        before,
        after,
      }),
    status: (delivery: string, number: number) =>
      webhook('status', delivery, {
        repository: recordedPush.repository,
        installation: recordedPush.installation,
        sha: f.api.pulls[number].headRefOid,
        branches: [{ name: f.api.pulls[number].headRefName }],
      }),
    /** A running cloud computer takes the turn without a start. */
    ready: async (id: string) => {
      await f.db
        .prepare("UPDATE workspaces SET state = 'ready' WHERE id = ?")
        .bind(id)
        .run()
    },
    restacks: (id: string) => restackMessages(f.request, id),
    endFix: async (id: string) => {
      await stopRunningTurn(f.request, id)
      await f.actor(id).advanceStartAlarm()
    },
  }
}
