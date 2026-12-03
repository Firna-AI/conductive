import { beforeAll, expect, it } from 'vitest'

import { outerWorkerBundle } from '../chat/integration/outer-runtime.test-support'
import {
  OTHER_WORKSPACE,
  OUTER_ORG,
} from '../chat/integration/outer-seed.test-support'
import { queueId } from '../merge-queue/contracts'
import { readQueueEntries } from '../merge-queue/data'
import { retargetFixture } from './workspace-retarget.test-support'

let bundle: string
beforeAll(async () => {
  bundle = await outerWorkerBundle('worker/features/entry.test-support.ts')
})

it('keeps the current target and gives a notice when the queue still holds a closed pull request', async () => {
  const f = await retargetFixture(bundle)
  try {
    expect((await f.queue()).status).toBe(204)
    f.api.pulls[2].state = 'CLOSED'
    const id = queueId({
      orgId: OUTER_ORG,
      githubRepositoryId: f.api.repositoryId,
    })
    const [entries, move] = await Promise.all([
      readQueueEntries(f.db, id),
      f.pending(),
    ])
    expect(entries.map(({ workspaceId }) => workspaceId)).toEqual([
      OTHER_WORKSPACE,
    ])
    const response = await f.retarget()
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      workspace: { id: OTHER_WORKSPACE, baseBranch: 'main' },
      notice:
        'The target branch did not change because the merge queue still holds this workspace. Try again after the workspace leaves the queue.',
    })
    const [target, pendingMove, currentEntries] = await Promise.all([
      f.target(),
      f.pending(),
      readQueueEntries(f.db, id),
    ])
    expect(target).toBeNull()
    expect(pendingMove).toEqual(move)
    expect(currentEntries).toEqual(entries)
    expect(f.api.pulls[2]).toMatchObject({
      state: 'CLOSED',
      baseRefName: 'main',
    })
    expect(f.patches()).toEqual([])
  } finally {
    await f.dispose()
  }
})
