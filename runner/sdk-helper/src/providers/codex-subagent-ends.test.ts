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

it.each([
  ['completed', 'done'],
  ['failed', 'failed'],
  ['interrupted', 'stopped'],
])(
  'ends the Agent line when the turn of its subagent ends as %s',
  async (status, state) => {
    const h = await codexAgents()
    h.spawn('child')
    h.turnStarted('child')
    vi.advanceTimersByTime(3_000)
    h.turnEnded('child', status)
    expect(h.tools().at(-1)).toEqual({
      ...agentLine,
      state,
      progress: progress(0, null, 4_000),
    })
  },
)

it('runs the Agent line again for a later turn of its subagent, with the steps of both turns', async () => {
  const h = await codexAgents()
  h.spawn('child')
  h.turnStarted('child')
  vi.advanceTimersByTime(10_000)
  h.step('child', command('read', 'cat src/app.ts'))
  h.turnEnded('child')
  vi.advanceTimersByTime(5_000)
  // The agent gives the idle subagent a follow-up task.
  h.turnStarted('child')
  vi.advanceTimersByTime(10_000)
  h.step('child', command('test', 'npm test'))
  h.turnEnded('child')
  expect(h.tools()).toEqual([
    { ...agentLine, state: 'running', progress: progress(0, null) },
    {
      ...agentLine,
      state: 'running',
      progress: progress(1, 'Running cat src/app.ts'),
    },
    {
      ...agentLine,
      state: 'done',
      progress: progress(1, 'Running cat src/app.ts', 11_000),
    },
    { ...agentLine, state: 'running', progress: progress(1, null) },
    {
      ...agentLine,
      state: 'running',
      progress: progress(2, 'Running npm test'),
    },
    {
      ...agentLine,
      state: 'done',
      progress: progress(2, 'Running npm test', 26_000),
    },
  ])
})

it.each([
  [
    'completes',
    'turn/completed',
    { turn: { id: 'codex-turn-1', status: 'completed' } },
    { type: 'result', state: 'finished', userMessageIds: ['message-1'] },
  ],
  [
    'fails',
    'error',
    { error: { message: 'The service is unavailable.' }, willRetry: false },
    {
      type: 'failed',
      code: 'agent_failed',
      message: 'The service is unavailable.',
    },
  ],
])(
  'ends a running Agent line as stopped before the session turn %s, and then changes it no more',
  async (_, method, params, end) => {
    const h = await codexAgents()
    h.spawn('child')
    h.turnStarted('child')
    vi.advanceTimersByTime(10_000)
    h.step('child', command('test', 'npm test'))
    vi.advanceTimersByTime(4_000)
    h.server.notify(method, { threadId: CONVERSATION, ...params })
    // The runner closes the agent process, but its last notifications can come.
    h.step('child', command('lint', 'npm run lint'))
    h.turnEnded('child')
    h.turnStarted('child')
    vi.advanceTimersByTime(10_000)
    expect(h.events.slice(-2)).toEqual([
      {
        type: 'tool',
        tool: {
          ...agentLine,
          state: 'stopped',
          progress: progress(1, 'Running npm test', 15_000),
        },
      },
      end,
    ])
  },
)

it('sends no held progress and keeps no timer after the agent closes', async () => {
  const h = await codexAgents()
  h.spawn('child')
  h.step('child', command('test', 'npm test'))
  await h.provider.close()
  // A timer would keep the helper process alive after the agent closes.
  expect(vi.getTimerCount()).toBe(0)
  vi.advanceTimersByTime(10_000)
  expect(h.tools()).toHaveLength(1)
})
