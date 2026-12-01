import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { createHarness, type TestHarness } from '../test-support/harness'
import {
  createChatFixture,
  WORKSPACE_ID,
  type ChatFixture,
} from './harness.test-support'
import { seedHistory } from './history-memory.test-support'
import { record, string } from './inputs'
let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
})
afterAll(async () => {
  await harness.dispose()
})
async function restoreLegacySummary(fixture: ChatFixture) {
  await fixture.storage.put('chat:v1:workspace-summary', {
    lastOutputEventNumber: 0,
    activeTurns: [],
  })
  await fixture.restart()
}
it('projects the stored cursor, visible output and dispatched work without treating queued input or metadata as output', async () => {
  const fixture = await createChatFixture(harness)
  const session = await fixture.createSession()
  await fixture.send(session.id, 'summary-message')
  expect(await fixture.chat.workspaceSummary(WORKSPACE_ID)).toEqual({
    throughEventNumber: 3,
    lastOutputEventNumber: 0,
    working: false,
  })
  const runner = await fixture.connect()
  runner.emit({ type: 'runner.ready' })
  await fixture.drain()
  const command = runner.commands.find((entry) => entry.type === 'turn')
  if (!command || command.type !== 'turn')
    throw new Error('The turn command is missing.')
  const turnId = command.turnId
  expect(await fixture.chat.workspaceSummary(WORKSPACE_ID)).toEqual({
    throughEventNumber: 5,
    lastOutputEventNumber: 0,
    working: true,
  })
  runner.emit({
    type: 'assistant.delta',
    sessionId: session.id,
    turnId,
    messageId: 'answer',
    text: 'An unread answer',
  })
  runner.emit({ type: 'workspace.title', name: 'Metadata only' })
  await fixture.drain()
  expect(await fixture.chat.workspaceSummary(WORKSPACE_ID)).toEqual({
    throughEventNumber: 7,
    lastOutputEventNumber: 6,
    working: true,
  })
  runner.emit({
    type: 'turn.completed',
    sessionId: session.id,
    turnId,
    state: 'finished',
    durationMs: 1,
    files: [],
    omittedFileCount: 0,
    userMessageIds: ['summary-message'],
  })
  await fixture.drain()
  const expected = {
    throughEventNumber: 9,
    lastOutputEventNumber: 8,
    working: false,
  }
  expect(await fixture.chat.workspaceSummary(WORKSPACE_ID)).toEqual(expected)
  await fixture.restart()
  expect(await fixture.chat.workspaceSummary(WORKSPACE_ID)).toEqual(expected)
  const history = await fixture.history(session.id)
  expect(
    string(
      record(
        history.events.find(({ event }) => event.type === 'assistant.delta')
          ?.event,
      ).text,
    ),
  ).toBe('An unread answer')
})
it('recovers a legacy summary title and original turn end beyond the first history page', async () => {
  const fixture = await createChatFixture(harness)
  const session = await fixture.createSession()
  await fixture.send(session.id, 'legacy-summary-message')
  const runner = await fixture.connect()
  runner.emit({ type: 'runner.ready' })
  await fixture.drain()
  const command = runner.commands.find((entry) => entry.type === 'turn')
  if (!command || command.type !== 'turn')
    throw new Error('The turn command is missing.')
  await seedHistory(fixture.storage, WORKSPACE_ID, fixture.clock.now(), [
    ...Array.from({ length: 4_100 }, () => ({
      type: 'workspace.title' as const,
      name: 'Earlier title',
    })),
    ...Array.from({ length: 40 }, (_, part) => ({
      type: 'assistant.delta' as const,
      sessionId: session.id,
      turnId: command.turnId,
      messageId: 'legacy-answer',
      text: `Answer part ${part}`,
    })),
  ])
  runner.emit({ type: 'workspace.title', name: 'Title on a later page' })
  runner.emit({
    type: 'turn.completed',
    sessionId: session.id,
    turnId: command.turnId,
    state: 'finished',
    durationMs: 1,
    files: [],
    omittedFileCount: 0,
    userMessageIds: ['legacy-summary-message'],
  })
  await fixture.drain()
  await restoreLegacySummary(fixture)
  expect(
    await fixture.chat.readWorkspace(WORKSPACE_ID, (view) =>
      view.lifecycleRecovery(),
    ),
  ).toEqual({
    runningTurns: [],
    lastTurnEndedAt: 1800000000000,
    title: { name: 'Title on a later page', occurredAt: 1800000000000 },
  })
  expect(await fixture.chat.workspaceSummary(WORKSPACE_ID)).toEqual({
    throughEventNumber: 4_148,
    lastOutputEventNumber: 4_147,
    working: false,
  })
})

it('reports a waiting turn until the runner starts it, and only when asked', async () => {
  const fixture = await createChatFixture(harness)
  const session = await fixture.createSession()
  const asked = { messageWaiting: true }
  expect(
    await fixture.chat.workspaceSummary(WORKSPACE_ID, asked),
  ).toMatchObject({ messageWaiting: false })
  await fixture.send(session.id, 'waiting-message')
  expect(
    await fixture.chat.workspaceSummary(WORKSPACE_ID, asked),
  ).toMatchObject({ messageWaiting: true, working: false })
  // A read that does not ask leaves the answer out.
  expect(await fixture.chat.workspaceSummary(WORKSPACE_ID)).not.toHaveProperty(
    'messageWaiting',
  )
  const runner = await fixture.connect()
  runner.emit({ type: 'runner.ready' })
  await fixture.drain()
  expect(
    await fixture.chat.workspaceSummary(WORKSPACE_ID, asked),
  ).toMatchObject({ messageWaiting: true, working: true })
  const command = runner.commands.find((entry) => entry.type === 'turn')
  if (!command) throw new Error('The turn command is missing.')
  runner.emit({
    type: 'turn.started',
    sessionId: session.id,
    turnId: command.turnId,
    senderId: command.message.sender.id,
    startedAt: fixture.clock.now(),
    choice: command.message.choice,
    messageIds: [command.message.id],
  })
  await fixture.drain()
  expect(
    await fixture.chat.workspaceSummary(WORKSPACE_ID, asked),
  ).toMatchObject({ messageWaiting: false, working: true })
})
