import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { createHarness, type TestHarness } from '../test-support/harness'
import { CLAUDE, WORKSPACE_ID } from './harness.test-support'
import { sessionRecord } from './retry.test-support'
import {
  firedWakeUp,
  scheduleCallerWakeUp,
} from './session-wake-up.test-support'
import { watchFixture, type WatchFixture } from './session-watch.test-support'
import { messageCommands } from './turn-lifecycle.test-support'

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

it.each(['lost before read', 'read before disconnect'] as const)(
  'stops a refused first wake-up command on reconnect when it was %s',
  async (firstSend) => {
    const wakeUp = await scheduleCallerWakeUp(f)
    await f.finishCaller()
    if (firstSend === 'lost before read')
      await f.setSendRule({ type: 'turn', drop: true })
    await f.fire()
    await f.setSendRule(null)
    const fired = await firedWakeUp(f, wakeUp.id)
    const sent = messageCommands(f.runner, fired.messageId)
    expect(sent).toHaveLength(firstSend === 'lost before read' ? 0 : 1)
    expect(
      await f.chat.store.read(WORKSPACE_ID, (view) =>
        view.message(fired.messageId),
      ),
    ).toMatchObject({ state: 'sent' })
    await f.send(f.source.id, 'first-authorized-input')
    f.transport.dropIncoming = (message) =>
      message.type === 'event' &&
      message.event.type === 'turn.started' &&
      message.event.turnId === fired.turnId
    const started =
      firstSend === 'read before disconnect'
        ? f.runner.emit({
            type: 'turn.started',
            sessionId: f.source.id,
            turnId: fired.turnId,
            messageIds: [fired.messageId],
            senderId: f.member.id,
            choice: CLAUDE,
            startedAt: f.clock.now(),
          })
        : undefined
    await f.disconnect(f.runner)
    await f.send(f.source.id, 'second-authorized-input')
    await f.env.DB.prepare(
      'DELETE FROM org_members WHERE org_id = ? AND user_id = ?',
    )
      .bind(f.org.id, f.member.id)
      .run()
    const outbound = f.runner.commands.length
    await f.connect(f.runner)
    expect(f.runner.commands.slice(outbound)).toMatchObject([
      { type: 'interrupt', turnId: fired.turnId },
    ])
    f.transport.dropIncoming = () => false
    if (started) {
      f.runner.sendEnvelope(started)
      await f.drain()
      expect(f.runner.commands.slice(outbound)).toMatchObject([
        { type: 'interrupt', turnId: fired.turnId },
      ])
    }
    f.runner.emit({
      type: 'turn.completed',
      sessionId: f.source.id,
      turnId: fired.turnId,
      state: 'stopped',
      durationMs: 0,
      files: [],
      omittedFileCount: 0,
      userMessageIds:
        firstSend === 'read before disconnect' ? [fired.messageId] : [],
    })
    await f.drain()

    const inputs = messageCommands(f.runner, 'first-authorized-input')
    expect(inputs).toMatchObject([
      { type: 'message', turnId: fired.turnId },
      { type: 'turn', message: { sender: { id: f.owner.id } } },
    ])
    const first = inputs[1]
    expect(first.turnId).not.toBe(fired.turnId)
    expect(messageCommands(f.runner, 'second-authorized-input')).toMatchObject([
      { type: 'message', turnId: first.turnId },
    ])
    expect(messageCommands(f.runner, fired.messageId)).toEqual(sent)
    const envelopes = (await f.history(f.source.id)).events
    expect(
      envelopes.flatMap(({ event, late }) =>
        event.type === 'turn.started' && event.turnId === fired.turnId
          ? [late]
          : [],
      ),
    ).toEqual(started ? [true] : [])
    const history = envelopes.map(({ event }) => event)
    expect(history).toContainEqual({
      type: 'session.wake-up-ended',
      sessionId: f.source.id,
      wakeUpId: wakeUp.id,
      at: wakeUp.at,
      outcome: {
        kind: 'could-not-start',
        reason: { kind: 'sender-unavailable' },
      },
    })
    expect(history.filter((event) => event.type === 'turn.failed')).toEqual([])
    expect(await sessionRecord(f, f.source.id)).toMatchObject({
      activeTurnId: first.turnId,
      retryMessageId: null,
    })
  },
)
