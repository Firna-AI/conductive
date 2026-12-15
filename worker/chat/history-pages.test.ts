import { expect, it } from 'vitest'
import type { WorkspaceEvent } from '../../src/shared/events'
import { nativeChatStore } from './native-store.test-support'
import { ChatStore } from './store'
import { saveHistoryEvent } from './history-storage'
import { CHAT_EVENT_PREFIX, CHAT_META, chatEventKey } from './storage-keys'
import { WorkspaceSummaryProjection } from './workspace-summary'
it('reads small events through the cutoff in one page of four-record storage lists', async () => {
  const { storage, setStorageHooks } = await nativeChatStore()
  const store = new ChatStore(storage, () => 25)
  await store.change(
    'workspace',
    async (transaction) => {
      for (let number = 1; number <= 70; number++)
        await transaction.emit({ type: 'workspace.title', name: `${number}` })
    },
    () => undefined,
  )
  const lists: DurableObjectListOptions[] = []
  await setStorageHooks({
    afterList: async (options) => {
      lists.push(options)
    },
  })
  const page = await store.read('workspace', (view) => view.history(0))
  expect(page.throughEventNumber).toBe(70)
  expect(page).not.toHaveProperty('hasMore')
  expect(page.events.map((envelope) => envelope.eventNumber)).toEqual(
    Array.from({ length: 70 }, (_, index) => index + 1),
  )
  expect(
    lists
      .filter((options) => options.prefix === CHAT_EVENT_PREFIX)
      .map((options) => options.limit),
  ).toEqual(Array.from({ length: 18 }, () => 4))
})
it('indexes legacy history before an append and removes replaced tree chunks', async () => {
  const { storage } = await nativeChatStore()
  const store = new ChatStore(storage, () => 25)
  await new WorkspaceSummaryProjection(
    storage,
    async () => [],
    async () => ({ events: [], throughEventNumber: 0 }),
  ).read(0)
  const context = { sessionId: 'session', turnId: 'turn', messageId: 'answer' }
  const events: WorkspaceEvent[] = [
    {
      type: 'files.snapshot',
      tree: {
        revision: 1,
        entries: Array.from({ length: 2000 }, (_, index) => ({
          path: `legacy-${index}-${'x'.repeat(600)}`,
          name: 'old',
          kind: 'file',
          change: null,
        })),
      },
    },
    { ...context, type: 'assistant.delta', text: 'Old pieces' },
    {
      ...context,
      type: 'assistant.completed',
      text: 'Full answer',
      userMessageIds: [],
    },
    { type: 'files.snapshot', tree: { revision: 2, entries: [] } },
  ]
  for (const [index, event] of events.entries())
    await saveHistoryEvent(storage, chatEventKey(index + 1), {
      workspaceId: 'workspace',
      eventNumber: index + 1,
      occurredAt: 25,
      event,
    })
  await storage.put(CHAT_META, {
    workspaceId: 'workspace',
    through: 4,
    commandThrough: 0,
  })
  const legacyChunks = [
    ...(await storage.list({ prefix: '' })).values(),
  ].filter((value) => typeof value === 'string')
  expect(legacyChunks.length).toBeGreaterThan(0)
  await store.change(
    'workspace',
    (transaction) =>
      transaction.emit({ type: 'workspace.title', name: 'Appended first' }),
    () => undefined,
  )
  const history = await store.read('workspace', (view) => view.history(0))
  expect(history.events.map((event) => event.eventNumber)).toEqual([2, 3, 4, 5])
  expect(history.events[0]?.event).toEqual({
    ...context,
    type: 'assistant.delta',
    text: '',
  })
  expect(history.throughEventNumber).toBe(5)
  expect(await storage.get(chatEventKey(1))).toBeUndefined()
  expect(
    [...(await storage.list({ prefix: '' })).values()].filter(
      (value) => typeof value === 'string',
    ),
  ).toEqual([])
})
it('keeps final answers and tool states with their progress and the newest tree without dropping live events', async () => {
  const { storage } = await nativeChatStore()
  const store = new ChatStore(storage, () => 25)
  const context = { sessionId: 'session', turnId: 'turn' }
  const tool = {
    id: 'tool',
    kind: 'run' as const,
    target: 'test',
    detail: null,
    omittedDetailBytes: 0,
  }
  const progress = (steps: number, endedAt: number | null) => ({
    steps,
    activity: endedAt === null ? `Step ${steps}` : null,
    startedAt: 20,
    endedAt,
  })
  const inputs: WorkspaceEvent[] = [
    { type: 'files.snapshot', tree: { revision: 1, entries: [] } },
    { ...context, type: 'assistant.delta', messageId: 'answer', text: 'Part' },
    {
      ...context,
      type: 'tool.updated',
      tool: { ...tool, state: 'running', progress: progress(0, null) },
    },
    {
      ...context,
      type: 'tool.updated',
      tool: { ...tool, state: 'running', progress: progress(5, null) },
    },
    {
      ...context,
      type: 'assistant.completed',
      messageId: 'answer',
      text: 'Complete answer',
      userMessageIds: [],
    },
    { ...context, type: 'assistant.delta', messageId: 'answer', text: 'Later' },
    {
      ...context,
      type: 'tool.updated',
      tool: { ...tool, state: 'done', progress: progress(9, 30) },
    },
    {
      ...context,
      type: 'tool.updated',
      tool: { ...tool, state: 'failed', progress: progress(12, 40) },
    },
    { ...context, type: 'assistant.delta', messageId: 'open', text: 'Keep' },
    {
      ...context,
      type: 'tool.updated',
      tool: {
        ...tool,
        id: 'open-tool',
        state: 'running',
        progress: progress(4, null),
      },
    },
    { type: 'files.snapshot', tree: { revision: 2, entries: [] } },
  ]
  const published: number[] = []
  for (const event of inputs)
    await store.change(
      'workspace',
      (transaction) => transaction.emit(event),
      (events) => published.push(...events.map((entry) => entry.eventNumber)),
    )
  expect(published).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  const history = await store.read('workspace', (view) => view.history(0))
  expect(history.throughEventNumber).toBe(11)
  expect(history.events.map((entry) => entry.eventNumber)).toEqual([
    2, 3, 5, 6, 8, 9, 10, 11,
  ])
  expect(history.events.map((entry) => entry.event)).toEqual([
    { ...inputs[1], text: '' },
    { ...context, type: 'tool.updated', tool: { ...tool, state: 'running' } },
    inputs[4],
    inputs[5],
    inputs[7],
    inputs[8],
    inputs[9],
    inputs[10],
  ])
  const resumed = await store.read('workspace', (view) => view.history(2))
  expect(resumed.events.map((entry) => entry.eventNumber)).toEqual([
    3, 5, 6, 8, 9, 10, 11,
  ])
})
