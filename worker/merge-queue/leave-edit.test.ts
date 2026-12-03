import { beforeAll, expect, it } from 'vitest'

import { OUTER_WORKSPACE } from '../chat/integration/outer-seed.test-support'
import { requireFeatureResult } from '../features/result'
import { HEAD_SHA, passedRun } from '../github/fake-pull'
import { BASE_CHANGE_JOB_KEY } from '../lifecycle/base-change-job'
import { mergeFixture, TOP_HEAD } from './merge.test-support'
import { queueBundle } from './queue.test-support'

let bundle: string
beforeAll(async () => {
  bundle = await queueBundle()
})

it('lets the queue save a base edit after the pull request bar reads it', async () => {
  const f = await mergeFixture(bundle, 'units')
  try {
    const base = () =>
      f.db
        .prepare('SELECT base_branch FROM workspaces WHERE id = ?')
        .bind(f.top)
        .first<string>('base_branch')
    const baseMove = async () =>
      new Map(await f.actor(f.top).inspectFeatureState()).get(
        BASE_CHANGE_JOB_KEY,
      )
    f.api.checks.set(HEAD_SHA, [{ ...passedRun, conclusion: 'FAILURE' }])
    await f.queue.advanceStartAlarm()
    expect(await base()).toBe('changes')
    const queuedMove = await baseMove()

    f.api.branches.set('refs/heads/review-target', TOP_HEAD)
    f.api.pulls[f.pullNumber].baseRefName = 'review-target'
    const bar = await f.bar(f.top)
    expect(bar.status).toBe(200)
    expect(await bar.json()).toMatchObject({
      banner: { baseBranch: 'review-target' },
      queue: { place: 2, count: 2 },
    })
    expect(await base()).toBe('changes')
    expect(await baseMove()).toEqual(queuedMove)

    requireFeatureResult(await f.queue.wakeMergeQueue(f.scope))
    await f.queue.advanceStartAlarm()
    expect((await f.entries()).map(({ workspaceId }) => workspaceId)).toEqual([
      OUTER_WORKSPACE,
    ])
    expect(await base()).toBe('review-target')
    expect(await baseMove()).toMatchObject({
      queueBase: { from: 'changes', to: 'review-target' },
    })
  } finally {
    await f.dispose()
  }
})

it.each(['Remove from queue', 'a refused Merge click'])(
  'keeps a member’s GitHub base edit when %s arrives first',
  async (action) => {
    const f = await mergeFixture(bundle, 'units')
    try {
      f.api.checks.set(HEAD_SHA, [{ ...passedRun, conclusion: 'FAILURE' }])
      await f.queue.advanceStartAlarm()
      expect(await f.queue.readStartAlarm()).toBeNull()
      f.api.branches.set('refs/heads/review-target', TOP_HEAD)
      f.api.pulls[f.pullNumber].baseRefName = 'review-target'
      const response =
        action === 'Remove from queue'
          ? await f.change('DELETE', f.top)
          : await f.click(f.top, 1)
      expect(response.status).toBe(action === 'Remove from queue' ? 204 : 409)
      if (response.status === 409) {
        expect(await response.json()).toHaveProperty(
          'error.code',
          'merge_queue_not_ready',
        )
        await f.queue.advanceStartAlarm()
      }
      expect((await f.entries()).map(({ workspaceId }) => workspaceId)).toEqual(
        [OUTER_WORKSPACE],
      )
      expect(f.api.pulls[f.pullNumber].baseRefName).toBe('review-target')
      expect(
        await f.db
          .prepare('SELECT base_branch FROM workspaces WHERE id = ?')
          .bind(f.top)
          .first('base_branch'),
      ).toBe('review-target')
      expect(f.api.requests.filter(({ method }) => method === 'PATCH')).toEqual(
        [],
      )
      expect(await (await f.bar(f.top)).json()).not.toHaveProperty('queueLeave')
    } finally {
      await f.dispose()
    }
  },
)
