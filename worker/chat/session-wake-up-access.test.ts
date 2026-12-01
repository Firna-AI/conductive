import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { requireFeatureResult } from '../features/result'
import { FakeRunner } from '../test-support/fake-runner'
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

async function scheduleForAnotherMembersTurn() {
  const at = f.clock.now()
  const { wakeUp } = requireFeatureResult(
    await f.actor.rpc.scheduleAgentWakeUp(
      f.org.id,
      WORKSPACE_ID,
      f.calling.turnId,
      { at, text: 'Check the result' },
      at,
    ),
  )
  await f.finishCaller()
  const running = await startTurn(f, f.runner, f.source.id, 'owner-receiving')
  return { wakeUp, running }
}

function revokeMembership() {
  return f.env.DB.prepare(
    'DELETE FROM org_members WHERE org_id = ? AND user_id = ?',
  )
    .bind(f.org.id, f.member.id)
    .run()
}

async function outcomes() {
  return (await f.history(f.source.id)).events
    .map(({ event }) => event)
    .filter(
      (event) =>
        event.type === 'session.wake-up-fired' ||
        event.type === 'session.wake-up-ended',
    )
}

it.each([
  ['membership', 'sender-unavailable'],
  ['login sharing', 'login-not-shared'],
] as const)(
  'ends a scheduled wake-up when its setter loses %s and another member has a running turn',
  async (revoked, reason) => {
    const { wakeUp, running } = await scheduleForAnotherMembersTurn()
    if (revoked === 'membership') await revokeMembership()
    else {
      await f.env.DB.prepare(
        'UPDATE agent_logins SET no_reuse = 1 WHERE user_id = ? AND agent = ?',
      )
        .bind(f.owner.id, 'claude')
        .run()
    }

    await f.fire()
    expect(await outcomes()).toEqual([
      {
        type: 'session.wake-up-ended',
        sessionId: f.source.id,
        wakeUpId: wakeUp.id,
        at: wakeUp.at,
        outcome: { kind: 'could-not-start', reason: { kind: reason } },
      },
    ])
    expect(
      await f.chat.store.read(WORKSPACE_ID, (view) =>
        view.turn(running.turnId),
      ),
    ).toMatchObject({ state: 'running', messageIds: ['owner-receiving'] })
  },
)

it.each(['alarm', 'runner reconnect'])(
  'ends a scheduled wake-up on %s when its setter loses membership before handoff to another member’s turn',
  async (boundary) => {
    const { wakeUp, running } = await scheduleForAnotherMembersTurn()
    await f.env.DB.prepare("UPDATE workspaces SET state = 'ready' WHERE id = ?")
      .bind(WORKSPACE_ID)
      .run()
    await f.disconnect(f.runner)
    await f.clock.advance(5_000)
    await f.fire()
    const [fired] = await outcomes()
    if (fired?.type !== 'session.wake-up-fired')
      throw new Error('The fired notice is missing.')
    expect(fired.turnId).toBe(running.turnId)
    expect(
      await f.chat.store.read(WORKSPACE_ID, (view) => view.wakeUps.resumes()),
    ).toMatchObject([{ id: wakeUp.id, messageId: fired.messageId }])

    await revokeMembership()
    if (boundary === 'alarm') {
      await f.clock.advance(30_000)
      await f.fire()
      await f.connect(f.runner)
    } else await f.connect(f.runner)
    await f.drain()
    expect(await outcomes()).toEqual([
      fired,
      {
        type: 'session.wake-up-ended',
        sessionId: f.source.id,
        wakeUpId: wakeUp.id,
        at: wakeUp.at,
        outcome: {
          kind: 'could-not-start',
          reason: { kind: 'sender-unavailable' },
        },
      },
    ])
    expect(
      await f.chat.store.read(WORKSPACE_ID, (view) => view.wakeUps.resumes()),
    ).toEqual([])
    expect(messageCommands(f.runner, fired.messageId)).toEqual([])
    expect(
      await f.chat.store.read(WORKSPACE_ID, (view) =>
        view.turn(running.turnId),
      ),
    ).toMatchObject({ state: 'running', messageIds: ['owner-receiving'] })
  },
)

it.each(['completion', 'computer restart'] as const)(
  'runs a wake-up moved by %s as its setter even with other unanswered input',
  async (mode) => {
    const { running } = await scheduleForAnotherMembersTurn()
    if (mode === 'computer restart') await f.disconnect(f.runner)
    await f.send(f.source.id, 'before-wake')
    await f.fire()
    const [fired] = await outcomes()
    if (fired?.type !== 'session.wake-up-fired')
      throw new Error('The fired notice is missing.')
    expect(fired.turnId).toBe(running.turnId)
    await f.send(f.source.id, 'after-wake')
    if (mode === 'completion') {
      f.runner.emit(terminalEvent(running, 'finished'))
    } else {
      await f.chat.stopWorkspace(WORKSPACE_ID, true)
      f.runner.emit(terminalEvent(running, 'stopped'))
      await f.connect(f.runner)
      f.runner.emit({ type: 'runner.ready' })
    }
    await f.drain()

    const first = messageCommands(f.runner, 'before-wake').at(-1)
    if (first?.type !== 'turn') throw new Error('The first input did not move.')
    expect(first.message.sender.id).toBe(f.owner.id)
    expect(
      messageCommands(f.runner, fired.messageId).filter(
        (command) => command.turnId === first.turnId,
      ),
    ).toEqual([])
    f.runner.emit(terminalEvent(first, 'finished'))
    await f.drain()
    const moved = messageCommands(f.runner, fired.messageId).at(-1)
    expect(moved).toMatchObject({
      type: 'turn',
      wakeUp: true,
      message: { sender: { id: f.member.id } },
    })
    if (moved?.type !== 'turn') throw new Error('The wake-up did not move.')
    expect(
      await f.chat.store.read(WORKSPACE_ID, (view) => view.turn(moved.turnId)),
    ).toMatchObject({ senderId: f.member.id, messageIds: [fired.messageId] })
    f.runner.emit(terminalEvent(moved, 'finished'))
    await f.drain()
    expect(messageCommands(f.runner, 'after-wake').at(-1)).toMatchObject({
      type: 'turn',
      message: { sender: { id: f.owner.id } },
    })
  },
)

it('ends a revoked wake-up at dispatch after handoff and sends the receiving turn’s other input', async () => {
  const { wakeUp, running } = await scheduleForAnotherMembersTurn()
  await f.disconnect(f.runner)
  const reconnecting = new FakeRunner({
    workspaceId: WORKSPACE_ID,
    streamId: 'wake-dispatch',
  })
  await f.connect(reconnecting)
  await f.fire()
  const [fired] = await outcomes()
  if (fired?.type !== 'session.wake-up-fired')
    throw new Error('The fired notice is missing.')
  expect(
    await f.chat.store.read(WORKSPACE_ID, (view) => view.wakeUps.resumes()),
  ).toEqual([])
  expect(messageCommands(reconnecting, fired.messageId)).toEqual([])

  await revokeMembership()
  await f.send(f.source.id, 'remaining-input')
  reconnecting.emit({ type: 'runner.ready' })
  await f.drain()
  expect(await outcomes()).toEqual([
    fired,
    {
      type: 'session.wake-up-ended',
      sessionId: f.source.id,
      wakeUpId: wakeUp.id,
      at: wakeUp.at,
      outcome: {
        kind: 'could-not-start',
        reason: { kind: 'sender-unavailable' },
      },
    },
  ])
  expect(messageCommands(reconnecting, fired.messageId)).toEqual([])
  expect(messageCommands(reconnecting, 'remaining-input')).toMatchObject([
    {
      type: 'message',
      turnId: running.turnId,
      message: { sender: { id: f.owner.id } },
    },
  ])
})
