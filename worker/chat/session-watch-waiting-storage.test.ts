import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import type { Session } from '../../src/shared/generated/Session'
import {
  sessionPath,
  sessionsPath,
  type SessionsResponse,
} from '../../src/shared/sessions'
import { requireFeatureResult } from '../features/result'
import { createHarness, type TestHarness } from '../test-support/harness'
import { WORKSPACE_ID } from './harness.test-support'
import { watchFixture, type WatchFixture } from './session-watch.test-support'
import { chatKey } from './storage-keys'
import type { ToolSessionRequest } from './tool-session-requests'

let harness: TestHarness
let f: WatchFixture
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
  f = await watchFixture(harness)
})
afterAll(async () => {
  await harness.dispose()
})

async function browserSession() {
  const response = await f.fetch(sessionsPath(f.org.id, WORKSPACE_ID))
  expect(response.status).toBe(200)
  const { sessions }: SessionsResponse = await response.json()
  const session = sessions.find(({ id }) => id === f.source.id)
  if (!session) throw new Error('The calling session is missing.')
  return session
}

it('hides a wait when the previous Worker saves the wake receipt', async () => {
  await f.recordWaiting()
  expect((await browserSession()).waitingWatches).toEqual([f.waitingEntry()])
  await f.finishTarget('finished')
  const watch = await f.ready()
  await f.changeWorkspace(WORKSPACE_ID, (view) =>
    view.watches.saveReceipt({
      watch,
      state: 'accepted',
      messageId: 'accepted-wake',
      resume: 'handed-off',
    }),
  )

  expect(await browserSession()).not.toHaveProperty('waitingWatches')
})

it('hides a wait when the previous Worker changes the Stop nonce', async () => {
  await f.recordWaiting()
  expect((await browserSession()).waitingWatches).toEqual([f.waitingEntry()])
  await f.changeWorkspace(WORKSPACE_ID, (view) =>
    view.watches.invalidate(f.source.id, 'explicit-stop'),
  )

  expect(await browserSession()).not.toHaveProperty('waitingWatches')
})

it('drops an inline legacy wait on read and stores only the base session on save', async () => {
  const key = chatKey('session', f.source.id)
  const stored = await f.storage.get<Session>(key)
  if (!stored) throw new Error('The stored session is missing.')
  await f.storage.put(key, {
    ...stored,
    waitingWatches: [f.waitingEntry(f.watch, 1000)],
  })
  expect(await browserSession()).not.toHaveProperty('waitingWatches')

  await f.recordWaiting()
  const renamed = await f.fetch(
    sessionPath(f.org.id, WORKSPACE_ID, f.source.id),
    { title: 'Renamed' },
    f.ownerCookie,
    'PATCH',
  )
  expect(renamed.status).toBe(200)
  expect(await renamed.json()).toMatchObject({
    session: { title: 'Renamed', waitingWatches: [f.waitingEntry()] },
  })
  const saved = await f.storage.get(key)
  expect(saved).toMatchObject({ title: 'Renamed' })
  expect(saved).not.toHaveProperty('waitingWatches')
})

it('leaves the pending watch out of a tool acceptance and its stored receipt', async () => {
  await f.recordWaiting()
  const sent = requireFeatureResult(
    await f.actor.rpc.writeAgentSession({
      kind: 'send',
      orgId: f.org.id,
      workspaceId: WORKSPACE_ID,
      callerWorkspaceId: WORKSPACE_ID,
      callerSessionId: f.target.id,
      senderUserId: f.owner.id,
      requestId: 'send-while-waiting',
      sessionId: f.source.id,
      input: { text: 'Check the calling session.' },
    }),
  )
  const records = await f.storage.list<ToolSessionRequest>({
    prefix: chatKey('tool-session-request', ''),
  })
  const receipts = [...records.values()]
  expect(receipts).toMatchObject([
    {
      accepted: {
        session: { id: f.source.id },
        message: { id: sent.message?.id },
      },
    },
  ])
  expect(receipts[0].accepted.session).not.toHaveProperty('waitingWatches')
  expect(sent.session).not.toHaveProperty('waitingWatches')
})
