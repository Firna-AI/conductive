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

function started(runId: string) {
  return {
    task_id: 'task-1',
    run_id: runId,
    tool_use_id: 'agent',
    task_type: 'local_agent',
    description: 'Find tests',
    is_backgrounded: true,
  }
}

function progress(runId: string, steps: number, description: string) {
  return { task_id: 'task-1', run_id: runId, description, usage: usage(steps) }
}

// A parked subagent ends its reply while its own command runs. The program
// ends its task, and wakes it later with a new run of the same task.
it.each([
  ['goes on from the count of the earlier run', 5],
  ['counts the later run from zero', 2],
])(
  'reopens the line of a subagent for a later run of its task, when the program %s',
  async (_, reported) => {
    const h = await claudeTasks()
    await h.call('agent', 'Agent', agentInput)
    await h.task('task_started', started('run-1'))
    await h.returned('agent')
    vi.advanceTimersByTime(10_000)
    await h.task('task_progress', progress('run-1', 3, 'Running npm test'))
    // A repeated count of the same run is no new run.
    await h.task('task_progress', progress('run-1', 3, 'Running npm test'))
    vi.advanceTimersByTime(5_000)
    await h.task('task_notification', notification('task-1', 'completed'))
    vi.advanceTimersByTime(60_000)
    await h.task('task_started', started('run-2'))
    vi.advanceTimersByTime(10_000)
    await h.task('task_progress', progress('run-2', reported, 'Reading a.ts'))
    vi.advanceTimersByTime(1_000)
    await h.task('task_notification', notification('task-1', 'completed'))
    expect(h.tools().slice(3)).toEqual([
      {
        ...agentLine,
        state: 'done',
        progress: {
          steps: 3,
          activity: 'Running npm test',
          startedAt: 1_000,
          endedAt: 16_000,
        },
      },
      {
        ...agentLine,
        state: 'running',
        progress: { steps: 3, activity: null, startedAt: 1_000, endedAt: null },
      },
      {
        ...agentLine,
        state: 'running',
        progress: {
          steps: 5,
          activity: 'Reading a.ts',
          startedAt: 1_000,
          endedAt: null,
        },
      },
      {
        ...agentLine,
        state: 'done',
        progress: {
          steps: 5,
          activity: 'Reading a.ts',
          startedAt: 1_000,
          endedAt: 87_000,
        },
      },
    ])
  },
)

// A later run always runs in the background, also when the first run of the
// task ran in the foreground and its line ended at the result of its call.
it('ends a reopened line at the end of its later run when the first run ran in the foreground', async () => {
  const h = await claudeTasks()
  await h.call('agent', 'Agent', { ...agentInput, run_in_background: false })
  await h.task('task_started', { ...started('run-1'), is_backgrounded: false })
  vi.advanceTimersByTime(3_000)
  await h.task('task_notification', notification('task-1', 'completed'))
  await h.returned('agent')
  vi.advanceTimersByTime(60_000)
  await h.task('task_started', started('run-2'))
  vi.advanceTimersByTime(5_000)
  await h.task('task_notification', notification('task-1', 'completed'))
  const progress = { steps: 0, activity: null, startedAt: 1_000 }
  expect(h.tools().slice(2)).toEqual([
    { ...agentLine, state: 'done', progress: { ...progress, endedAt: 4_000 } },
    {
      ...agentLine,
      state: 'running',
      progress: { ...progress, endedAt: null },
    },
    { ...agentLine, state: 'done', progress: { ...progress, endedAt: 69_000 } },
  ])
})

it('keeps a running line as it is when a later run of its task starts', async () => {
  const h = await claudeTasks()
  await h.call('agent', 'Agent', agentInput)
  await h.task('task_started', started('run-1'))
  await h.returned('agent')
  await h.task('task_started', started('run-2'))
  expect(h.tools()).toHaveLength(2)
})
