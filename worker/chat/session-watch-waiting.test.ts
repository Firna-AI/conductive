import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { sessionPaths } from '../../src/shared/sessions'
import { requireFeatureResult } from '../features/result'
import { createHarness, type TestHarness } from '../test-support/harness'
import { WORKSPACE_ID } from './harness.test-support'
import { sessionFor } from './session-record'
import { watchFixture, type WatchFixture } from './session-watch.test-support'
import { startTurn } from './turn-lifecycle.test-support'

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

async function waitingWatches() {
  const session = await f.chat.store.read(WORKSPACE_ID, (view) =>
    sessionFor(view, f.source.id),
  )
  return session.waitingWatches
}

function storedWait(watchId = f.watch.watchId) {
  return f.chat.store.read(WORKSPACE_ID, (view) =>
    view.watches.waitingRecord(f.source.id, watchId),
  )
}

async function secondWatch() {
  const target = await f.createSession()
  const turn = await startTurn(f, f.runner, target.id, 'second-watched-message')
  const watch = requireFeatureResult(
    await f.actor.rpc.watchAgentSession({
      orgId: f.org.id,
      workspaceId: WORKSPACE_ID,
      sessionId: target.id,
      caller: f.caller,
      turnId: turn.turnId,
    }),
  )
  if (watch.state !== 'watching')
    throw new Error('The second watch is missing.')
  return watch
}

async function sourceUpdatesAfter(eventNumber: number) {
  return (await f.history(f.source.id)).events
    .filter((entry) => entry.eventNumber > eventNumber)
    .map(({ event }) => event)
    .filter(
      (event) =>
        event.type === 'session.updated' && event.session.id === f.source.id,
    )
}

it('keeps waits in call order when writes arrive in reverse order', async () => {
  const firstCallAt = f.clock.now()
  await f.clock.advance(1)
  const secondCallAt = f.clock.now()
  const second = await secondWatch()
  await f.clock.advance(1)
  await f.recordWaiting(second, secondCallAt)
  await f.recordWaiting(f.watch, firstCallAt)

  expect(await waitingWatches()).toMatchObject([
    { watchId: f.watch.watchId, createdAt: firstCallAt },
    { watchId: second.watchId, createdAt: secondCallAt },
  ])
})

it('moves a wait to its earlier call time when the repeat writes first', async () => {
  const second = await secondWatch()
  await f.recordWaiting(f.watch, 3000)
  await f.recordWaiting(second, 2000)
  await f.recordWaiting(f.watch, 1000)

  expect(await waitingWatches()).toEqual([
    f.waitingEntry(f.watch, 1000),
    f.waitingEntry(second, 2000),
  ])
})

it('removes only the accepted watch and sends the remaining waits after the wake', async () => {
  const second = await secondWatch()
  await f.recordWaiting(second)
  await f.recordWaiting()
  expect(await waitingWatches()).toMatchObject([
    { watchId: second.watchId, createdAt: f.clock.now() },
    { watchId: f.watch.watchId, createdAt: f.clock.now() },
  ])
  await f.finishCaller()
  const cursor = (await f.history(f.source.id)).throughEventNumber
  await f.finishTarget('finished')
  await f.fire()

  expect(await f.receipt()).toMatchObject({ state: 'accepted' })
  expect(await waitingWatches()).toMatchObject([{ watchId: second.watchId }])
  expect(await storedWait()).toBeUndefined()
  const events = (await f.history(f.source.id)).events
    .filter(({ eventNumber }) => eventNumber > cursor)
    .map(({ event }) => event)
  const wakeIndex = events.findIndex(
    (event) => event.type === 'session.watch-notice',
  )
  expect(events[wakeIndex]).toMatchObject({
    type: 'session.watch-notice',
    watchId: f.watch.watchId,
  })
  expect(events[wakeIndex + 1]).toMatchObject({
    type: 'session.updated',
    session: { id: f.source.id, waitingWatches: [{ watchId: second.watchId }] },
  })
})

it('shows a late wait on reopen and replaces it with the wake', async () => {
  await f.finishCaller()
  const close = await f.fetch(
    sessionPaths.close(f.org.id, WORKSPACE_ID, f.source.id),
    { stopRunningTurn: false },
  )
  expect(close.status).toBe(200)
  await f.recordWaiting()
  const reopened = await f.fetch(
    sessionPaths.reopen(f.org.id, WORKSPACE_ID, f.source.id),
    {},
  )
  expect(reopened.status).toBe(200)
  expect(await reopened.json()).toMatchObject({
    session: {
      id: f.source.id,
      closedAt: null,
      waitingWatches: [f.waitingEntry()],
    },
  })

  await f.finishTarget('finished')
  await f.fire()
  expect(await f.receipt()).toMatchObject({ state: 'accepted' })
  expect(await f.notices()).toMatchObject([{ watchId: f.watch.watchId }])
  expect(await waitingWatches()).toBeUndefined()
})

it('clears a wait at suppressed delivery when the caller stays closed', async () => {
  await f.recordWaiting()
  await f.finishCaller()
  const close = await f.fetch(
    sessionPaths.close(f.org.id, WORKSPACE_ID, f.source.id),
    { stopRunningTurn: false },
  )
  expect(close.status).toBe(200)
  const cursor = (await f.history(f.source.id)).throughEventNumber
  expect(await waitingWatches()).toMatchObject([{ watchId: f.watch.watchId }])

  await f.finishTarget('finished')
  await f.fire()
  expect(await f.receipt()).toMatchObject({ state: 'suppressed' })
  expect(await f.notices()).toEqual([])
  expect(await waitingWatches()).toBeUndefined()
  expect(await storedWait()).toBeUndefined()
  const updates = await sourceUpdatesAfter(cursor)
  expect(updates).toHaveLength(1)
  expect(updates[0]).not.toHaveProperty('session.waitingWatches')
})

it('keeps a late write out of the session when the wake already has a receipt', async () => {
  await f.finishTarget('finished')
  await f.fire()
  expect(await f.receipt()).toMatchObject({ state: 'accepted' })
  const cursor = (await f.history(f.source.id)).throughEventNumber

  await f.recordWaiting()
  expect(await waitingWatches()).toBeUndefined()
  expect(await sourceUpdatesAfter(cursor)).toEqual([])
})

it('clears all waits on idle tool Stop and ignores late writes from before Stop', async () => {
  const second = await secondWatch()
  await f.recordWaiting()
  await f.recordWaiting(second)
  expect(await waitingWatches()).toMatchObject([
    { watchId: f.watch.watchId },
    { watchId: second.watchId },
  ])
  await f.finishCaller()
  const cursor = (await f.history(f.source.id)).throughEventNumber
  const reply = requireFeatureResult(
    await f.actor.rpc.manageAgentSession(
      {
        kind: 'stop',
        orgId: f.org.id,
        workspaceId: WORKSPACE_ID,
        sessionId: f.source.id,
        callerWorkspaceId: WORKSPACE_ID,
        callerSessionId: f.target.id,
        senderUserId: f.owner.id,
      },
      f.env.APP_ORIGIN,
    ),
  )
  expect(reply).toMatchObject({ state: 'idle', turnId: null })
  expect(await waitingWatches()).toBeUndefined()
  expect(await storedWait()).toBeUndefined()
  expect(await storedWait(second.watchId)).toBeUndefined()

  expect(await f.receipt()).toBeUndefined()
  await f.recordWaiting()
  expect(await waitingWatches()).toBeUndefined()
  await f.finishTarget('finished')
  await f.fire()
  expect(await f.receipt()).toMatchObject({ state: 'suppressed' })
  expect(await f.notices()).toEqual([])
  expect(await waitingWatches()).toBeUndefined()
  const updates = await sourceUpdatesAfter(cursor)
  expect(updates).toHaveLength(1)
  expect(updates[0]).not.toHaveProperty('session.waitingWatches')
})

it('keeps the waits cleared when an explicit queued Stop saves the session again', async () => {
  await f.recordWaiting()
  expect(await waitingWatches()).toMatchObject([{ watchId: f.watch.watchId }])
  await f.finishCaller()
  await f.disconnect(f.runner)
  const queued = await f.send(f.source.id, 'queued-calling-message')
  const turnId = await f.chat.store.read(WORKSPACE_ID, (view) =>
    view.messageTurn(queued.message.id),
  )
  if (!turnId) throw new Error('The queued turn is missing.')
  await f.stop(f.source.id, turnId)
  expect(await waitingWatches()).toBeUndefined()
})
