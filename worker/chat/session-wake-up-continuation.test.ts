import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { createHarness, type TestHarness } from '../test-support/harness'
import { WORKSPACE_ID } from './harness.test-support'
import {
  retryRequest,
  retryUnavailable,
  sessionRecord,
} from './retry.test-support'
import {
  firedWakeUp,
  scheduleCallerWakeUp,
} from './session-wake-up.test-support'
import { watchFixture, type WatchFixture } from './session-watch.test-support'
import {
  messageCommands,
  startTurn,
  terminalEvent,
} from './turn-lifecycle.test-support'

let harness: TestHarness
let f: WatchFixture
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
  f = await watchFixture(harness, true)
})
afterAll(async () => {
  await harness.dispose()
})

it.each([
  'failure',
  'runner stop',
  'software restart',
  'computer stop',
] as const)('continues a sent but unanswered wake-up after %s', async (end) => {
  const wakeUp = await scheduleCallerWakeUp(f)
  await f.finishCaller()
  const running = await startTurn(f, f.runner, f.source.id, 'owner-turn')
  await f.fire()
  const fired = await firedWakeUp(f, wakeUp.id)
  expect(messageCommands(f.runner, fired.messageId)).toMatchObject([
    { type: 'message', turnId: running.turnId },
  ])
  expect(
    await f.chat.store.read(WORKSPACE_ID, (view) =>
      view.message(fired.messageId),
    ),
  ).toMatchObject({ state: 'sent' })
  await f.send(f.source.id, 'sent-member-message')

  if (end === 'failure') {
    f.runner.emit(terminalEvent(running, 'failed'))
  } else if (end === 'runner stop') {
    f.runner.emit(
      terminalEvent(running, 'stopped', [running.message.id, fired.messageId]),
    )
  } else {
    await f.disconnect(f.runner)
    if (end === 'software restart')
      await f.chat.stopTurnsForRestart(WORKSPACE_ID)
    else await f.chat.stopWorkspace(WORKSPACE_ID)
    await f.connect(f.runner)
    expect(messageCommands(f.runner, fired.messageId)).toMatchObject([
      { type: 'message', turnId: running.turnId },
    ])
    expect(f.runner.commands).toContainEqual(
      expect.objectContaining({ type: 'interrupt', turnId: running.turnId }),
    )
    f.runner.emit(terminalEvent(running, 'stopped'))
  }
  await f.drain()

  const commands = messageCommands(f.runner, fired.messageId)
  expect(commands).toMatchObject([
    { type: 'message', turnId: running.turnId },
    { type: 'turn', wakeUp: true, message: { sender: { id: f.member.id } } },
  ])
  const continuation = commands[1]
  expect(continuation.turnId).not.toBe(running.turnId)
  expect(
    await f.chat.store.read(WORKSPACE_ID, (view) =>
      view.turn(continuation.turnId),
    ),
  ).toMatchObject({ senderId: f.member.id, messageIds: [fired.messageId] })
  expect(messageCommands(f.runner, 'sent-member-message')).toMatchObject([
    { type: 'message', turnId: running.turnId },
  ])
  if (end === 'failure') {
    expect(await sessionRecord(f, f.source.id)).toMatchObject({
      activeTurnId: continuation.turnId,
      retryMessageId: null,
    })
    const retry = await retryRequest(f, f.source.id, 'owner-turn')
    expect(retry.status).toBe(409)
    expect(await retry.json()).toEqual(retryUnavailable)

    if (continuation.type !== 'turn')
      throw new Error('The joined wake-up did not start a new turn.')
    f.runner.emit(terminalEvent(continuation, 'failed'))
    await f.drain()
    expect(messageCommands(f.runner, fired.messageId)).toEqual(commands)
    expect(await sessionRecord(f, f.source.id)).toMatchObject({
      activeTurnId: null,
      retryMessageId: fired.messageId,
    })
  }
})

it('discards a fired wake-up on explicit Stop even when the runner reports finished', async () => {
  const wakeUp = await scheduleCallerWakeUp(f)
  await f.finishCaller()
  const running = await startTurn(f, f.runner, f.source.id, 'owner-turn')
  await f.fire()
  const fired = await firedWakeUp(f, wakeUp.id)
  await f.send(f.source.id, 'ordinary-unanswered')
  await f.stop(f.source.id, running.turnId)
  f.runner.emit(terminalEvent(running, 'finished'))
  await f.drain()
  expect(messageCommands(f.runner, fired.messageId)).toMatchObject([
    { type: 'message', turnId: running.turnId },
  ])
  expect(messageCommands(f.runner, 'ordinary-unanswered')).toMatchObject([
    { type: 'message', turnId: running.turnId },
    { type: 'turn', message: { sender: { id: f.owner.id } } },
  ])
})

it('clears the old retry from the saved session and its event when a wake-up starts', async () => {
  const wakeUp = await scheduleCallerWakeUp(f, f.clock.now() + 5_000)
  f.runner.emit(terminalEvent(f.calling, 'failed'))
  await f.drain()
  expect((await sessionRecord(f, f.source.id)).retryMessageId).toBe(
    f.calling.message.id,
  )
  await f.clock.advance(5_000)
  await f.fire()
  const fired = await firedWakeUp(f, wakeUp.id)
  const session = await sessionRecord(f, f.source.id)
  const event = (await f.history(f.source.id)).events.findLast(
    ({ event }) =>
      event.type === 'session.updated' &&
      event.session.activeTurnId === fired.turnId,
  )?.event
  const retry = await retryRequest(f, f.source.id, f.calling.message.id)
  expect({
    saved: {
      activeTurnId: session.activeTurnId,
      retryMessageId: session.retryMessageId,
    },
    event,
    retry: { status: retry.status, body: await retry.json() },
  }).toMatchObject({
    saved: { activeTurnId: fired.turnId, retryMessageId: null },
    event: {
      type: 'session.updated',
      session: { activeTurnId: fired.turnId, retryMessageId: null },
    },
    retry: { status: 409, body: retryUnavailable },
  })
})
