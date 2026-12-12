import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  agentLine,
  agentProgress as progress,
  codexAgents,
  command,
  CONVERSATION,
} from '../../test-support/codex-agents'
import { mockComputerServer } from '../../test-support/computer-mcp'

beforeEach(mockComputerServer)
afterEach(() => vi.useRealTimers())

/** A collaboration call of Codex, before its thread exists. */
const collab = (tool: string) => ({
  id: tool,
  type: 'collabAgentToolCall',
  tool,
  status: 'inProgress',
  senderThreadId: CONVERSATION,
  receiverThreadIds: [],
  prompt: null,
  model: null,
  reasoningEffort: null,
  agentsStates: {},
})

/** A spawn of the older multi-agent tools of Codex. */
const olderSpawn = {
  ...collab('spawnAgent'),
  id: 'spawn',
  prompt: 'Find the tests.',
}

it('keeps the Agent line of a subagent running, with at most one progress update in 10 seconds, until its turn ends', async () => {
  const h = await codexAgents()
  h.spawn('child')
  h.turnStarted('child')
  // The agent waits for its subagent. The wait gets no line.
  h.item('item/started', CONVERSATION, collab('wait'))
  vi.advanceTimersByTime(1_000)
  h.step('child', command('read', 'cat src/app.ts'))
  vi.advanceTimersByTime(2_000)
  h.step('child', command('test', 'npm test'))
  // The text of the subagent is not a step, and it stays out of the chat.
  h.step('child', { id: 'child-answer', type: 'agentMessage', text: 'Done.' })
  vi.advanceTimersByTime(6_999)
  expect(h.tools()).toHaveLength(1)
  vi.advanceTimersByTime(5_001)
  // Codex tells the agent that the subagent ended, and ends its turn.
  h.item('item/completed', CONVERSATION, {
    id: 'subagent-completed-child-turn',
    type: 'subAgentActivity',
    kind: 'completed',
    agentThreadId: 'child',
    agentPath: '/root/helper',
    model: null,
    reasoningEffort: null,
  })
  h.turnEnded('child')
  h.item('item/completed', CONVERSATION, {
    ...collab('wait'),
    status: 'completed',
  })
  expect(h.tools()).toEqual([
    { ...agentLine, state: 'running', progress: progress(0, null) },
    {
      ...agentLine,
      state: 'running',
      progress: progress(2, 'Running npm test'),
    },
    {
      ...agentLine,
      state: 'done',
      progress: progress(2, 'Running npm test', 16_000),
    },
  ])
  expect(h.events).not.toContainEqual(
    expect.objectContaining({ messageId: 'child-answer' }),
  )
  expect(h.events).not.toContainEqual(
    expect.objectContaining({ type: 'result' }),
  )
})

it('gives a spawn of the older multi-agent tools the same line, with the thread from the end of the call', async () => {
  const h = await codexAgents()
  h.item('item/started', CONVERSATION, olderSpawn)
  h.item('item/completed', CONVERSATION, {
    ...olderSpawn,
    status: 'completed',
    receiverThreadIds: ['child'],
  })
  h.turnStarted('child')
  vi.advanceTimersByTime(10_000)
  h.step('child', command('test', 'npm test'))
  h.turnEnded('child')
  const line = { ...agentLine, detail: 'Find the tests.' }
  expect(h.tools()).toEqual([
    { ...line, state: 'running', progress: progress(0, null) },
    { ...line, state: 'running', progress: progress(1, 'Running npm test') },
    {
      ...line,
      state: 'done',
      progress: progress(1, 'Running npm test', 11_000),
    },
  ])
})

it('ends the Agent line of a spawn call that fails as failed', async () => {
  const h = await codexAgents()
  h.item('item/started', CONVERSATION, olderSpawn)
  vi.advanceTimersByTime(1_000)
  h.item('item/completed', CONVERSATION, { ...olderSpawn, status: 'failed' })
  expect(h.tools().at(-1)).toEqual({
    ...agentLine,
    detail: 'Find the tests.',
    state: 'failed',
    progress: progress(0, null, 2_000),
  })
})

it('counts the items of a nested subagent into the line of its top-level subagent', async () => {
  const h = await codexAgents()
  h.spawn('child')
  h.turnStarted('child')
  vi.advanceTimersByTime(10_000)
  h.spawn('grandchild', 'child', 'nested-spawn', '/root/helper/sub')
  h.turnStarted('grandchild')
  h.step('grandchild', command('read', 'cat docs/setup.md'))
  h.step('grandchild', command('test', 'npm test'))
  h.turnEnded('grandchild')
  vi.advanceTimersByTime(5_000)
  h.turnEnded('child')
  expect(h.tools()).toEqual([
    { ...agentLine, state: 'running', progress: progress(0, null) },
    { ...agentLine, state: 'running', progress: progress(1, 'Using Agent') },
    {
      ...agentLine,
      state: 'done',
      progress: progress(3, 'Running npm test', 16_000),
    },
  ])
})

it('names the current step as the chat names the newest tool item of the subagent', async () => {
  const h = await codexAgents()
  h.spawn('child')
  for (const item of [
    command('test', 'npm test'),
    {
      id: 'preview',
      type: 'mcpToolCall',
      server: 'conductive',
      tool: 'open_preview',
      arguments: { url: 'http://localhost:3000' },
    },
    { id: 'search', type: 'webSearch', query: 'vitest fake timers' },
  ]) {
    vi.advanceTimersByTime(10_000)
    h.step('child', item)
  }
  expect(h.tools().map((tool) => tool.progress?.activity)).toEqual([
    null,
    'Running npm test',
    'Using open_preview',
    'Searching vitest fake timers',
  ])
})

it('keeps the newest step as the current step when an earlier step ends after it', async () => {
  const h = await codexAgents()
  h.spawn('child')
  vi.advanceTimersByTime(10_000)
  const read = command('read', 'cat src/app.ts')
  const test = command('test', 'npm test')
  h.item('item/started', 'child', read)
  h.item('item/started', 'child', test)
  h.item('item/completed', 'child', { ...test, status: 'completed' })
  h.item('item/completed', 'child', { ...read, status: 'completed' })
  h.turnEnded('child')
  expect(h.tools().at(-1)).toEqual({
    ...agentLine,
    state: 'done',
    progress: progress(2, 'Running npm test', 11_000),
  })
})

it('takes no step from a subagent item that the chat cannot read, and keeps the agent process', async () => {
  const h = await codexAgents()
  h.spawn('child')
  vi.advanceTimersByTime(10_000)
  h.step('child', {
    id: 'odd',
    type: 'mcpToolCall',
    server: 'conductive',
    tool: 'open_preview',
    arguments: ['http://localhost:3000'],
  })
  h.step('child', command('test', 'npm test'))
  expect(h.server.closed).toBe(false)
  expect(h.tools().at(-1)).toEqual({
    ...agentLine,
    state: 'running',
    progress: progress(1, 'Running npm test'),
  })
})
