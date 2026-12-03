import { expect, it } from 'vitest'

import type { RunnerEvent } from '../../src/shared/generated/RunnerEvent'
import type { RunnerTurn } from '../../src/shared/generated/RunnerTurn'
import { automaticRestartFixture } from './automatic-restart.test-support'
import { setupBackendTests } from './backend-test-hooks'
import { RESTART_COMMAND, UPDATE_CHECK_COMMAND } from './software-restart'

const fixtureForTest = setupBackendTests()

function stoppedEnd({ sessionId, turnId, message }: RunnerTurn): RunnerEvent {
  return {
    type: 'turn.completed',
    sessionId,
    turnId,
    state: 'stopped',
    durationMs: 0,
    files: [],
    omittedFileCount: 0,
    userMessageIds: [message.id],
  }
}

it('restarts for a sent turn that the runner never started, and sends that turn again at readiness', async () => {
  const f = await automaticRestartFixture(fixtureForTest(), 'running')
  await f.tick(179_999)
  expect(f.commands()).toEqual([])
  // The prior alarm schedules its next check after this boundary.
  await f.setOffset(180_000)
  await f.actor.native.api.controls.dispatchAlarm()
  expect(f.commands()).toEqual([UPDATE_CHECK_COMMAND, RESTART_COMMAND])
  expect(await f.originalTurnEnds()).toEqual([])

  const replacement = await f.connect('replacement')
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'welcome', confirmedThrough: 1 }),
  ])
  await replacement.ready()
  const { commandId, sessionId, turnId, message } = f.firstTurn
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'confirm', throughEventNumber: 2 }),
    expect.objectContaining({
      type: 'turn',
      commandId,
      sessionId,
      turnId,
      message: expect.objectContaining({ id: message.id, state: 'sent' }),
    }),
  ])
  expect(await f.lifecycle()).toMatchObject({
    state: 'working',
    runnerConnected: true,
  })
})

it('ends a sent turn once when the restarted runner reports that it had received it', async () => {
  const f = await automaticRestartFixture(fixtureForTest(), 'running')
  await f.tick(180_000)
  expect(f.commands()).toEqual([UPDATE_CHECK_COMMAND, RESTART_COMMAND])

  const replacement = await f.connect('replacement')
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'welcome', confirmedThrough: 1 }),
  ])
  const end = stoppedEnd(f.firstTurn)
  await replacement.emit(end)
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'confirm', throughEventNumber: 2 }),
  ])
  expect(await f.originalTurnEnds()).toEqual([{ event: end, late: undefined }])

  await replacement.ready()
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'confirm', throughEventNumber: 3 }),
  ])
})

it('sends a queued later message in a new turn after the restarted runner ends the first turn', async () => {
  const f = await automaticRestartFixture(fixtureForTest(), 'running')
  await f.send()
  await f.tick(180_000)
  expect(f.commands()).toEqual([UPDATE_CHECK_COMMAND, RESTART_COMMAND])

  const replacement = await f.connect('replacement')
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'welcome', confirmedThrough: 1 }),
  ])
  await replacement.emit(stoppedEnd(f.firstTurn))
  await replacement.ready()
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'confirm', throughEventNumber: 2 }),
    expect.objectContaining({ type: 'confirm', throughEventNumber: 3 }),
    expect.objectContaining({
      type: 'turn',
      turnId: expect.not.stringMatching(f.firstTurn.turnId),
      message: expect.objectContaining({
        id: 'waiting-message',
        state: 'sent',
      }),
    }),
  ])
})

it('sends a message accepted during the restart in a new turn after the runner ends the kept turn', async () => {
  const f = await automaticRestartFixture(fixtureForTest(), 'running')
  await f.tick(180_000)
  expect(f.commands()).toEqual([UPDATE_CHECK_COMMAND, RESTART_COMMAND])
  await f.send('during-restart')

  const replacement = await f.connect('replacement')
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'welcome', confirmedThrough: 1 }),
  ])
  await replacement.emit(stoppedEnd(f.firstTurn))
  await replacement.ready()
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'confirm', throughEventNumber: 2 }),
    expect.objectContaining({ type: 'confirm', throughEventNumber: 3 }),
    expect.objectContaining({
      type: 'turn',
      turnId: expect.not.stringMatching(f.firstTurn.turnId),
      message: expect.objectContaining({
        id: 'during-restart',
        state: 'sent',
      }),
    }),
  ])
})

it('ends an unconfirmed turn once when a member asks for Stop before the automatic restart', async () => {
  const f = await automaticRestartFixture(fixtureForTest(), 'running')
  await f.stopOriginalTurn()
  await f.tick(180_000)
  expect(f.commands()).toEqual([UPDATE_CHECK_COMMAND, RESTART_COMMAND])
  expect(await f.originalTurnEnds()).toEqual([
    { event: stoppedEnd(f.firstTurn), late: undefined },
  ])
})

it('ends a kept turn once when the automatic restart fails', async () => {
  const f = await automaticRestartFixture(fixtureForTest(), 'running')
  f.fixture.boat.beforeCommand = async (command) => {
    if (command === RESTART_COMMAND) f.fixture.boat.synchronousExitCode = 1
  }
  await f.tick(180_000)
  expect(f.commands()).toEqual([UPDATE_CHECK_COMMAND, RESTART_COMMAND])
  expect(await f.lifecycle()).toMatchObject({
    state: 'error',
    error: { code: 'restart_failed' },
  })
  expect(await f.originalTurnEnds()).toEqual([
    { event: stoppedEnd(f.firstTurn), late: undefined },
  ])
})

it('sends a queued follow-up once with the resent turn', async () => {
  const f = await automaticRestartFixture(fixtureForTest(), 'running')
  await f.send()
  await f.tick(180_000)
  expect(f.commands()).toEqual([UPDATE_CHECK_COMMAND, RESTART_COMMAND])

  const replacement = await f.connect('replacement')
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'welcome', confirmedThrough: 1 }),
  ])
  await expect(replacement.ready()).resolves.toBeUndefined()
  const { commandId, sessionId, turnId, message } = f.firstTurn
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'confirm', throughEventNumber: 2 }),
    expect.objectContaining({
      type: 'turn',
      commandId,
      sessionId,
      turnId,
      message: expect.objectContaining({ id: message.id, state: 'sent' }),
    }),
    expect.objectContaining({
      type: 'message',
      sessionId,
      turnId,
      message: expect.objectContaining({
        id: 'waiting-message',
        state: 'sent',
      }),
    }),
  ])

  await replacement.emit({
    type: 'turn.started',
    sessionId,
    turnId,
    senderId: message.sender.id,
    choice: message.choice,
    startedAt: f.fixture.runtime.dependencies.now(),
    messageIds: [message.id],
  })
  const finished = {
    type: 'turn.completed',
    sessionId,
    turnId,
    state: 'finished',
    durationMs: 0,
    files: [],
    omittedFileCount: 0,
    userMessageIds: [message.id, 'waiting-message'],
  } satisfies RunnerEvent
  await replacement.emit(finished)
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'confirm', throughEventNumber: 3 }),
    expect.objectContaining({ type: 'confirm', throughEventNumber: 4 }),
  ])
  expect(await f.originalTurnEnds()).toEqual([
    { event: finished, late: undefined },
  ])
})

it('fails a refused resend and advances its queued follow-up', async () => {
  const f = await automaticRestartFixture(fixtureForTest(), 'running')
  await f.send()
  await f.tick(180_000)
  expect(f.commands()).toEqual([UPDATE_CHECK_COMMAND, RESTART_COMMAND])
  await f.fixture.runtime.env.DB.prepare(
    'DELETE FROM agent_logins WHERE user_id = ?',
  )
    .bind(f.fixture.user.id)
    .run()

  const replacement = await f.connect('replacement')
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'welcome', confirmedThrough: 1 }),
  ])
  await expect(replacement.ready()).resolves.toBeUndefined()
  const { sessionId, turnId, message } = f.firstTurn
  expect(await f.originalTurnEnds()).toEqual([
    {
      event: expect.objectContaining({
        type: 'turn.failed',
        turnId,
        retryMessageId: message.id,
        error: expect.objectContaining({ code: 'agent_login_required' }),
      }),
      late: undefined,
    },
  ])
  expect(await replacement.take()).toEqual([
    expect.objectContaining({ type: 'confirm', throughEventNumber: 2 }),
    expect.objectContaining({ type: 'interrupt', sessionId, turnId }),
  ])
  const { events } = await f.actor.native.api.controls.history(f.workspaceId)
  expect(
    events.filter(({ event }) => event.type === 'turn.failed'),
  ).toMatchObject([
    { event: { sessionId, turnId, retryMessageId: message.id } },
    {
      event: {
        sessionId,
        turnId: expect.not.stringMatching(turnId),
        retryMessageId: 'waiting-message',
        error: { code: 'agent_login_required' },
      },
    },
  ])
  expect(await f.lifecycle()).toMatchObject({
    state: 'ready',
    runnerConnected: true,
  })
})
