import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { sessionsPath, sessionPaths } from '../../src/shared/sessions'
import { requireFeatureResult } from '../features/result'
import { createHarness, type TestHarness } from '../test-support/harness'
import { WORKSPACE_ID } from './harness.test-support'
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

it.each(['idle Close', 'Close with Stop'] as const)(
  'reopens after %s and sends the session update to an open tab',
  async (mode) => {
    const at = f.clock.now() + 10_000
    const { wakeUp } = requireFeatureResult(
      await f.actor.rpc.scheduleAgentWakeUp(
        f.org.id,
        WORKSPACE_ID,
        f.calling.turnId,
        { at, text: 'Continue in this session' },
        f.clock.now(),
      ),
    )
    await f.finishCaller()
    const running =
      mode === 'Close with Stop'
        ? await startTurn(f, f.runner, f.source.id, 'close-this-turn')
        : null
    const close = await f.fetch(
      sessionPaths.close(f.org.id, WORKSPACE_ID, f.source.id),
      {
        stopRunningTurn: running !== null,
      },
    )
    expect(close.status).toBe(200)
    if (running) {
      await f.clock.advance(10_000)
      await f.fire()
      const beforeClose = await f.history(f.source.id)
      expect(
        beforeClose.events.filter(
          ({ event }) => event.type === 'session.wake-up-fired',
        ),
      ).toEqual([])
      f.runner.emit(terminalEvent(running, 'stopped'))
      await f.drain()
    }
    const path = sessionsPath(f.org.id, WORKSPACE_ID)
    expect(await (await f.fetch(path)).json()).toMatchObject({
      history: [{ id: f.source.id, closedAt: expect.any(Number) }],
    })
    const { throughEventNumber } = await f.history(f.source.id)
    const tab = await f.tab(throughEventNumber)
    try {
      await f.clock.advance(running ? 30_000 : 10_000)
      await f.fire()
      const updates = tab.messages.flatMap((value) =>
        value.type === 'event' ? [value.envelope.event] : [],
      )
      expect(updates).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            type: 'session.updated',
            session: expect.objectContaining({
              id: f.source.id,
              closedAt: null,
            }),
          }),
          expect.objectContaining({
            type: 'session.wake-up-fired',
            wakeUpId: wakeUp.id,
            sessionId: f.source.id,
          }),
        ]),
      )
      const fired = updates.find(
        (event) => event.type === 'session.wake-up-fired',
      )
      if (!fired) throw new Error('The fired wake-up is missing.')
      expect(messageCommands(f.runner, fired.messageId)).toMatchObject([
        {
          type: 'turn',
          sessionId: f.source.id,
          turnId: fired.turnId,
          message: {
            sender: { id: f.member.id },
            text: 'Wake-up:\n\nContinue in this session',
          },
        },
      ])
      expect(await (await f.fetch(path)).json()).toMatchObject({
        sessions: expect.arrayContaining([
          expect.objectContaining({
            id: f.source.id,
            closedAt: null,
            activeTurnId: fired.turnId,
          }),
        ]),
        history: [],
      })
    } finally {
      await tab.close()
    }
  },
)
