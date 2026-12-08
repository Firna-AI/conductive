import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { claudeTasks, notification } from '../../test-support/claude-tasks'
import { mockComputerServer } from '../../test-support/computer-mcp'

beforeEach(mockComputerServer)
afterEach(() => vi.useRealTimers())

const shell = {
  id: 'shell',
  kind: 'run',
  target: 'npm run dev',
  detail: 'Serve the app',
  omittedDetailBytes: 0,
}

async function backgroundCommand() {
  const h = await claudeTasks()
  await h.call('shell', 'Bash', {
    command: 'npm run dev',
    description: 'Serve the app',
    run_in_background: true,
  })
  await h.task('task_started', {
    task_id: 'shell-task',
    tool_use_id: 'shell',
    task_type: 'local_bash',
    description: 'Serve the app',
    is_backgrounded: true,
  })
  return h
}

it.each([
  ['completed', 'done'],
  ['failed', 'failed'],
  ['stopped', 'stopped'],
])(
  'keeps a background command call running with no progress until its task ends as %s',
  async (status, state) => {
    const h = await backgroundCommand()
    await h.returned('shell')
    await h.replied()
    vi.advanceTimersByTime(60_000)
    expect(h.tools()).toEqual([{ ...shell, state: 'running' }])
    await h.task('task_notification', notification('shell-task', status))
    expect(h.tools()).toEqual([
      { ...shell, state: 'running' },
      { ...shell, state },
    ])
  },
)

it('ends a background command call at the end of its task, also before the call returns', async () => {
  const h = await backgroundCommand()
  await h.task('task_notification', notification('shell-task', 'failed'))
  await h.returned('shell')
  expect(h.tools()).toEqual([
    { ...shell, state: 'running' },
    { ...shell, state: 'failed' },
  ])
})

it('keeps a background command call running when its task ends with an unknown status', async () => {
  const h = await backgroundCommand()
  await h.returned('shell')
  await h.task('task_notification', notification('shell-task', 'paused'))
  expect(h.tools()).toEqual([{ ...shell, state: 'running' }])
})

type Agent = Awaited<ReturnType<typeof backgroundCommand>>

it.each([
  [
    'a model request of the same reply fails',
    (h: Agent) =>
      h.sdk.raw({
        type: 'result',
        subtype: 'error_during_execution',
        is_error: true,
        errors: ['The request failed.'],
      }),
    { type: 'failed', code: 'agent_failed', message: 'The request failed.' },
  ],
  [
    'the agent process ends',
    async (h: Agent) => {
      h.sdk.close()
      await new Promise((resolve) => setImmediate(resolve))
    },
    {
      type: 'failed',
      code: 'agent_exited',
      message: 'The agent process ended.',
    },
  ],
])(
  'ends a call whose task still runs as stopped when %s',
  async (_, fail, failure) => {
    const h = await backgroundCommand()
    await h.returned('shell')
    await fail(h)
    expect(h.events.slice(-2)).toEqual([
      { type: 'tool', tool: { ...shell, state: 'stopped' } },
      failure,
    ])
  },
)
