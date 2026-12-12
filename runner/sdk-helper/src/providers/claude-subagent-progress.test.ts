import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  agentInput,
  agentLine,
  claudeTasks,
  usage,
} from '../../test-support/claude-tasks'
import { mockComputerServer } from '../../test-support/computer-mcp'

beforeEach(mockComputerServer)
afterEach(() => vi.useRealTimers())

const started = {
  task_id: 'task-1',
  run_id: 'run-1',
  tool_use_id: 'agent',
  task_type: 'local_agent',
  description: 'Find tests',
  is_backgrounded: true,
}

const ended = {
  task_id: 'task-1',
  run_id: 'run-1',
  tool_use_id: 'agent',
  status: 'completed',
  output_file: '/tmp/tasks/task-1.output',
  summary: 'Found the tests',
}

/**
 * The pinned `claude` program runs the `Agent` tool in the background when
 * the call sets no `run_in_background`. A probe of 2.1.339 through the SDK
 * `query()` showed this.
 */
async function backgroundSubagent() {
  const h = await claudeTasks()
  await h.call('agent', 'Agent', agentInput)
  await h.task('task_started', started)
  await h.returned('agent')
  return h
}

it('keeps a background subagent call running with its progress until its task ends', async () => {
  const h = await backgroundSubagent()
  // The reply of the main agent ends, and the turn waits for the subagent.
  await h.replied()
  vi.advanceTimersByTime(10_000)
  await h.task('task_progress', {
    task_id: 'task-1',
    tool_use_id: 'agent',
    description: 'Reading src/app.ts',
    usage: usage(2),
    last_tool_name: 'Read',
  })
  vi.advanceTimersByTime(5_000)
  await h.task('task_notification', ended)
  expect(h.tools()).toEqual([
    { ...agentLine, state: 'running' },
    {
      ...agentLine,
      state: 'running',
      progress: { steps: 0, activity: null, startedAt: 1_000, endedAt: null },
    },
    {
      ...agentLine,
      state: 'running',
      progress: {
        steps: 2,
        activity: 'Reading src/app.ts',
        startedAt: 1_000,
        endedAt: null,
      },
    },
    {
      ...agentLine,
      state: 'done',
      progress: {
        steps: 2,
        activity: 'Reading src/app.ts',
        startedAt: 1_000,
        endedAt: 16_000,
      },
    },
  ])
})

it('counts the steps of a nested subagent into the call of the top-level subagent', async () => {
  const h = await backgroundSubagent()
  await h.task('task_started', {
    task_id: 'task-2',
    run_id: 'run-2',
    tool_use_id: 'nested-agent',
    parent_task_id: 'task-1',
    task_type: 'local_agent',
    description: 'Read the docs',
    is_backgrounded: false,
  })
  vi.advanceTimersByTime(10_000)
  await h.task('task_progress', {
    task_id: 'task-1',
    description: 'Reading tests/app.test.ts',
    usage: usage(3),
  })
  await h.task('task_progress', {
    task_id: 'task-2',
    description: 'Reading docs/setup.md',
    usage: usage(4),
  })
  await h.task('task_notification', { ...ended, task_id: 'task-2' })
  vi.advanceTimersByTime(1_000)
  await h.task('task_notification', ended)
  expect(h.tools().at(-1)).toEqual({
    ...agentLine,
    state: 'done',
    progress: {
      steps: 7,
      activity: 'Reading docs/setup.md',
      startedAt: 1_000,
      endedAt: 12_000,
    },
  })
})

it('takes the current step from the activity text, else from the last tool, else gives none', async () => {
  const h = await backgroundSubagent()
  // The program gives the task description when no step has an activity text.
  for (const fields of [
    { description: 'Reading src/app.ts', last_tool_name: 'Read' },
    {
      description: 'Find tests',
      last_tool_name: 'mcp__conductive__open_preview',
    },
    { description: 'Find tests' },
  ]) {
    vi.advanceTimersByTime(10_000)
    await h.task('task_progress', {
      task_id: 'task-1',
      usage: usage(1),
      ...fields,
    })
  }
  expect(h.tools().map((tool) => tool.progress?.activity)).toEqual([
    undefined,
    null,
    'Reading src/app.ts',
    'open_preview',
    null,
  ])
})

it.each([[-1], [1.5]])(
  'ignores a progress whose step count is %s',
  async (steps) => {
    const h = await backgroundSubagent()
    vi.advanceTimersByTime(10_000)
    await h.task('task_progress', {
      task_id: 'task-1',
      description: 'Reading src/app.ts',
      usage: { total_tokens: 100, tool_uses: steps, duration_ms: 1_000 },
    })
    expect(h.tools()).toHaveLength(2)
  },
)

it('keeps the progress of a call whose whole message comes after its task started', async () => {
  const h = await claudeTasks()
  const stream = (event: object) => h.sdk.raw({ type: 'stream_event', event })
  await stream({ type: 'message_start', message: { id: 'message-agent' } })
  await stream({
    type: 'content_block_start',
    index: 0,
    content_block: { type: 'tool_use', id: 'agent', name: 'Agent', input: {} },
  })
  await h.task('task_started', started)
  await h.call('agent', 'Agent', agentInput)
  const progress = {
    steps: 0,
    activity: null,
    startedAt: 1_000,
    endedAt: null,
  }
  expect(h.tools()).toEqual([
    { ...agentLine, detail: null, state: 'running' },
    { ...agentLine, detail: null, state: 'running', progress },
    { ...agentLine, state: 'running', progress },
  ])
})

it('sends no held progress and keeps no timer after the agent closes', async () => {
  const h = await backgroundSubagent()
  await h.task('task_progress', {
    task_id: 'task-1',
    description: 'Reading src/app.ts',
    usage: usage(1),
  })
  await h.provider.close()
  // A timer would keep the helper process alive after the agent closes.
  expect(vi.getTimerCount()).toBe(0)
  vi.advanceTimersByTime(10_000)
  expect(h.tools()).toHaveLength(2)
})
