import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  agentInput,
  agentLine,
  claudeTasks,
  notification,
  usage,
} from '../../test-support/claude-tasks'
import { mockComputerServer } from '../../test-support/computer-mcp'

beforeEach(mockComputerServer)
afterEach(() => vi.useRealTimers())

async function foregroundSubagent() {
  const h = await claudeTasks()
  await h.call('agent', 'Agent', { ...agentInput, run_in_background: false })
  await h.task('task_started', {
    task_id: 'task-1',
    tool_use_id: 'agent',
    task_type: 'local_agent',
    description: 'Find tests',
    is_backgrounded: false,
  })
  return h
}

it('ends a foreground subagent call at its result, with the end time of its task', async () => {
  const h = await foregroundSubagent()
  vi.advanceTimersByTime(3_000)
  await h.task('task_notification', notification('task-1', 'completed'))
  vi.advanceTimersByTime(1_000)
  await h.returned('agent', true)
  expect(h.tools().slice(2)).toEqual([
    {
      ...agentLine,
      state: 'failed',
      progress: { steps: 0, activity: null, startedAt: 1_000, endedAt: 4_000 },
    },
  ])
})

it('keeps a subagent call running after the program moves its task to the background', async () => {
  const h = await foregroundSubagent()
  await h.task('task_updated', {
    task_id: 'task-1',
    patch: { is_backgrounded: true },
  })
  await h.returned('agent')
  expect(h.tools()).toHaveLength(2)
  vi.advanceTimersByTime(5_000)
  await h.task('task_notification', notification('task-1', 'completed'))
  expect(h.tools().slice(2)).toEqual([
    {
      ...agentLine,
      state: 'done',
      progress: { steps: 0, activity: null, startedAt: 1_000, endedAt: 6_000 },
    },
  ])
})

it.each([
  ['an ambient task', { tool_use_id: 'agent', ambient: true }],
  ['a task that no call of the main agent started', { tool_use_id: 'other' }],
])('changes no call line for %s', async (_, fields) => {
  const h = await claudeTasks()
  await h.call('agent', 'Agent', agentInput)
  await h.task('task_started', {
    task_id: 'task-1',
    task_type: 'local_agent',
    description: 'Find tests',
    is_backgrounded: true,
    ...fields,
  })
  await h.task('task_progress', {
    task_id: 'task-1',
    description: 'Reading src/app.ts',
    usage: usage(1),
  })
  await h.returned('agent')
  expect(h.tools()).toEqual([
    { ...agentLine, state: 'running' },
    { ...agentLine, state: 'done' },
  ])
})

it('leaves a call that returned as it was when a task names it later', async () => {
  const h = await claudeTasks()
  await h.call('agent', 'Agent', agentInput)
  await h.returned('agent')
  await h.task('task_started', {
    task_id: 'task-1',
    tool_use_id: 'agent',
    task_type: 'local_agent',
    description: 'Find tests',
    is_backgrounded: true,
  })
  await h.task('task_notification', notification('task-1', 'failed'))
  expect(h.tools()).toEqual([
    { ...agentLine, state: 'running' },
    { ...agentLine, state: 'done' },
  ])
})

it('keeps the call of the first run of a task when a later run names another call', async () => {
  const h = await claudeTasks()
  const run = (runId: string, call: string) =>
    h.task('task_started', {
      task_id: 'task-1',
      run_id: runId,
      tool_use_id: call,
      task_type: 'local_agent',
      description: 'Find tests',
      is_backgrounded: true,
    })
  await h.call('agent', 'Agent', agentInput)
  await run('run-1', 'agent')
  await h.returned('agent')
  await h.task('task_notification', notification('task-1', 'completed'))
  await h.call('message', 'SendMessage', { to: 'task-1', message: 'Go on.' })
  await run('run-2', 'message')
  await h.returned('message')
  const message = {
    id: 'message',
    kind: 'other',
    target: 'SendMessage',
    detail: null,
    omittedDetailBytes: 0,
  }
  expect(h.tools().filter((tool) => tool.id === 'message')).toEqual([
    { ...message, state: 'running' },
    { ...message, state: 'done' },
  ])
})
