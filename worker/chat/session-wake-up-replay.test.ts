import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { createHarness, type TestHarness } from '../test-support/harness'
import { CLAUDE, WORKSPACE_ID } from './harness.test-support'
import { retryRequest, sessionRecord } from './retry.test-support'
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

it('moves an accepted wake-up on restart and offers Try again if the new turn fails before answering', async () => {
  const wakeUp = await scheduleCallerWakeUp(f)
  await f.finishCaller()
  await f.fire()
  const fired = await firedWakeUp(f, wakeUp.id)
  const [first] = messageCommands(f.runner, fired.messageId)
  if (first?.type !== 'turn') throw new Error('The wake-up did not start.')
  const started = {
    type: 'turn.started' as const,
    sessionId: f.source.id,
    turnId: first.turnId,
    senderId: f.member.id,
    choice: CLAUDE,
    startedAt: f.clock.now(),
    messageIds: [fired.messageId],
  }
  f.runner.emit(started)
  await f.drain()

  await f.disconnect(f.runner)
  await f.chat.stopTurnsForRestart(WORKSPACE_ID)
  f.runner.emit(terminalEvent(first, 'stopped'))
  await f.connect(f.runner)

  const commands = messageCommands(f.runner, fired.messageId)
  expect(commands).toMatchObject([
    { type: 'turn', turnId: first.turnId },
    { type: 'turn', wakeUp: true, message: { sender: { id: f.member.id } } },
  ])
  const replacement = commands[1]
  if (replacement.type !== 'turn') throw new Error('The wake-up did not move.')
  expect(replacement.turnId).not.toBe(first.turnId)
  f.runner.emit({ ...started, turnId: replacement.turnId })
  const failed = terminalEvent(replacement, 'failed')
  f.runner.emit(failed)
  await f.drain()
  expect(messageCommands(f.runner, fired.messageId)).toEqual(commands)
  expect(await sessionRecord(f, f.source.id)).toMatchObject({
    activeTurnId: null,
    retryMessageId: fired.messageId,
  })
  expect(
    (await f.history(f.source.id)).events.map(({ event }) => event),
  ).toContainEqual(failed)
  expect((await retryRequest(f, f.source.id, fired.messageId)).status).toBe(202)
})

it.each(['finished', 'stopped'] as const)(
  'reconciles a saved answer before a %s end releases the remaining input',
  async (end) => {
    const wakeUp = await scheduleCallerWakeUp(f)
    await f.finishCaller()
    const running = await startTurn(f, f.runner, f.source.id, 'owner-turn')
    await f.fire()
    const fired = await firedWakeUp(f, wakeUp.id)
    const [first] = messageCommands(f.runner, fired.messageId)
    expect(first).toMatchObject({ type: 'message', turnId: running.turnId })

    await f.disconnect(f.runner)
    await f.chat.stopWorkspace(WORKSPACE_ID)
    const replacement = await sessionRecord(f, f.source.id)
    expect(replacement.activeTurnId).not.toBe(running.turnId)
    await f.send(f.source.id, 'next-member-input', f.memberCookie)
    f.runner.emit({ type: 'runner.ready' })
    const answer = {
      type: 'assistant.completed' as const,
      sessionId: f.source.id,
      turnId: running.turnId,
      messageId: 'saved-answer',
      text: 'The check is complete.',
      userMessageIds: [fired.messageId],
    }
    f.runner.emit(answer)
    f.runner.emit(
      terminalEvent(running, end, [running.message.id, fired.messageId]),
    )
    await f.connect(f.runner)

    expect(messageCommands(f.runner, fired.messageId)).toEqual([first])
    expect(messageCommands(f.runner, 'next-member-input')).toMatchObject([
      {
        type: 'turn',
        turnId: replacement.activeTurnId,
        message: { sender: { id: f.member.id } },
      },
    ])
    expect((await f.history(f.source.id)).events).toContainEqual(
      expect.objectContaining({ event: answer, late: true }),
    )
  },
)

it('starts the member message after a delayed Stop cancels the watch between it and the replayed wake-up', async () => {
  const wakeUp = await scheduleCallerWakeUp(f)
  await f.fire()
  const fired = await firedWakeUp(f, wakeUp.id)
  const [initial] = messageCommands(f.runner, fired.messageId)
  expect(initial).toMatchObject({ type: 'message', turnId: f.calling.turnId })

  await f.finishTarget('finished')
  await f.disconnect(f.runner)
  await f.fire()
  const [notice] = await f.notices()
  expect(notice).toMatchObject({ turnId: f.calling.turnId })
  await f.send(f.source.id, 'member-after-watch', f.memberCookie)
  await f.chat.stopTurnsForRestart(WORKSPACE_ID)
  const replacement = (await sessionRecord(f, f.source.id)).activeTurnId
  if (!replacement) throw new Error('The continuation is missing.')
  expect(
    await f.chat.store.read(WORKSPACE_ID, (view) => view.turn(replacement)),
  ).toMatchObject({
    state: 'queued',
    messageIds: [fired.messageId, notice.messageId, 'member-after-watch'],
  })

  await f.stop(f.source.id, f.calling.turnId)
  f.runner.emit({
    type: 'assistant.completed',
    sessionId: f.source.id,
    turnId: f.calling.turnId,
    messageId: 'answer-before-restart',
    text: 'The check is complete.',
    userMessageIds: [fired.messageId],
  })
  f.runner.emit(
    terminalEvent(f.calling, 'stopped', [
      f.calling.message.id,
      fired.messageId,
    ]),
  )
  await f.connect(f.runner)

  expect(messageCommands(f.runner, 'member-after-watch')).toMatchObject([
    {
      type: 'turn',
      turnId: replacement,
      message: { sender: { id: f.member.id } },
    },
  ])
  expect(messageCommands(f.runner, fired.messageId)).toEqual([initial])
  expect(messageCommands(f.runner, notice.messageId)).toEqual([])
  expect(await f.receipt()).toMatchObject({
    state: 'accepted',
    resume: 'cancelled',
  })
  expect(await f.notices()).toEqual([notice])
})
