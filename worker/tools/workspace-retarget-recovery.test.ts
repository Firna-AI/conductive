import { afterEach, beforeAll, expect, it } from 'vitest'

import { agentWorkspacePaths } from '../../src/shared/agent-workspaces.test-support'
import { lastShellWorkspaceEvent } from '../app-api/feature-shell.test-support'
import { outerWorkerBundle } from '../chat/integration/outer-runtime.test-support'
import {
  OTHER_WORKSPACE,
  OUTER_ORG,
} from '../chat/integration/outer-seed.test-support'
import { featureState } from '../features/fixture.test-support'
import { heldOperation } from '../test-support/held-operation'
import {
  retargetFixture,
  type RetargetFixture,
} from './workspace-retarget.test-support'

let bundle: string
let fixture: RetargetFixture | undefined
beforeAll(async () => {
  bundle = await outerWorkerBundle('worker/features/entry.test-support.ts')
})
afterEach(async () => {
  await fixture?.dispose()
})

it('returns GitHub unavailable without changing state when a required read or write cannot complete', async () => {
  const f = (fixture = await retargetFixture(bundle))
  for (const step of ['RepositoryBranch', 'QueuePull', 'ChangePullBase']) {
    const operations: string[] = []
    f.api.onRequest = async (operation) => {
      operations.push(operation)
      if (operation === step) throw new Error('GitHub connection lost.')
    }
    const response = await f.retarget()
    expect(response.status, step).toBe(502)
    expect(await response.json()).toEqual({
      error: {
        code: 'github_unavailable',
        message: 'GitHub is not available. Try again.',
      },
    })
    expect(operations.at(-1)).toBe(step)
    expect(f.api.pulls[2].baseRefName).toBe('main')
    expect(await f.target()).toBeNull()
    expect(await f.pending()).toBeUndefined()
  }
})

it('returns GitHub unavailable after a lost reply and follows the accepted base on the next read', async () => {
  const f = (fixture = await retargetFixture(bundle))
  f.api.loseNextBaseWriteReply = true
  const response = await f.retarget()
  expect(response.status).toBe(502)
  expect(await response.json()).toMatchObject({
    error: { code: 'github_unavailable' },
  })
  expect(f.api.pulls[2].baseRefName).toBe('release/next')
  expect(await f.target()).toBeNull()
  expect(await f.pending()).toBeUndefined()
  expect(await f.refresh()).toMatchObject({
    ok: true,
    value: { banner: { baseBranch: 'release/next' } },
  })
  expect(await f.target()).toBe('release/next')
  expect(await f.pending()).toMatchObject({ target: 'release/next' })
  expect(f.patches()).toHaveLength(1)
})

it('returns a record-write failure after the GitHub edit and repairs the record at the next read', async () => {
  const f = (fixture = await retargetFixture(bundle))
  await f.db
    .prepare(
      `CREATE TRIGGER refuse_target BEFORE UPDATE OF base_branch ON workspaces
    BEGIN SELECT RAISE(ABORT, 'Test target record write failed'); END`,
    )
    .run()
  const response = await f.retarget()
  expect(response.status).toBe(500)
  expect(await response.json()).toMatchObject({
    error: { code: 'internal_error' },
  })
  expect(f.api.pulls[2].baseRefName).toBe('release/next')
  expect(await f.target()).toBeNull()
  expect(await f.pending()).toBeUndefined()
  await f.db.prepare('DROP TRIGGER refuse_target').run()
  expect(await f.refresh()).toMatchObject({ ok: true })
  expect(await f.target()).toBe('release/next')
  expect(await f.pending()).toMatchObject({ target: 'release/next' })
})

it('returns membership_required and schedules an app read after the sender leaves during the final GitHub read', async () => {
  const f = (fixture = await retargetFixture(bundle))
  expect(await f.refresh()).toMatchObject({
    ok: true,
    value: { banner: { baseBranch: 'main' } },
  })
  f.api.onRequest = async (operation) => {
    if (operation === 'BannerLookup')
      await f.db
        .prepare('DELETE FROM org_members WHERE org_id = ? AND user_id = ?')
        .bind(OUTER_ORG, 'member')
        .run()
  }

  const response = await f.retarget()
  expect(response.status, await response.clone().text()).toBe(403)
  expect(await response.json()).toMatchObject({
    error: { code: 'membership_required' },
  })
  expect(await f.target()).toBe('release/next')
  expect(f.api.pulls[2].baseRefName).toBe('release/next')
  const records = featureState(await f.targetActor.inspectFeatureState())
  expect(records.get('github:state')).toMatchObject({
    banner: { baseBranch: 'main' },
  })
  expect(
    [...records]
      .filter(([key]) => key.startsWith('github-refresh:'))
      .map(([, read]) => read),
  ).toEqual([
    expect.objectContaining({
      request: {
        workspace: expect.objectContaining({ id: OTHER_WORKSPACE }),
        signal: {},
      },
    }),
  ])
})

it('commits a chat event during the GitHub edit and keeps GitHub refresh behind it', async () => {
  const f = (fixture = await retargetFixture(bundle))
  const write = heldOperation()
  const operations: string[] = []
  f.api.onRequest = async (operation) => {
    operations.push(operation)
    if (operation === 'ChangePullBase') await write.wait()
  }
  const request = f.retarget()
  await write.entered
  try {
    expect(await f.target(OTHER_WORKSPACE)).toBeNull()
    const refresh = f.refresh()
    const rename = await f.post(agentWorkspacePaths.rename(OTHER_WORKSPACE), {
      name: 'Renamed during the edit',
    })
    expect(rename.status).toBe(200)
    expect(
      await lastShellWorkspaceEvent(f, OUTER_ORG, OTHER_WORKSPACE),
    ).toMatchObject({
      type: 'workspace.updated',
      workspace: { id: OTHER_WORKSPACE, name: 'Renamed during the edit' },
    })
    expect(f.api.pulls[2].baseRefName).toBe('main')
    write.release()
    expect((await request).status).toBe(200)
    expect(await refresh).toMatchObject({
      ok: true,
      value: { banner: { baseBranch: 'release/next' } },
    })
    expect(operations.indexOf('BannerLookup')).toBeGreaterThan(
      operations.indexOf('ChangePullBase'),
    )
    expect(await f.pending()).toMatchObject({
      change: { from: 'main', to: 'release/next' },
    })
  } finally {
    write.release()
  }
})
