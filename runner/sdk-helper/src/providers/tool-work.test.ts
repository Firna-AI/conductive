import { expect, it } from 'vitest'

import type { ToolCall } from '../generated/ToolCall'
import { ToolWork, type WorkClock } from './tool-work'

/** A clock and timers that move only when the test advances them. */
function fakeClock() {
  let now = 1_000
  const timers = new Set<{ at: number; run: () => void }>()
  const clock: WorkClock = {
    now: () => now,
    later: (run, ms) => {
      const timer = { at: now + ms, run }
      timers.add(timer)
      return () => timers.delete(timer)
    },
  }
  const advance = (ms: number) => {
    now += ms
    for (const timer of [...timers])
      if (timer.at <= now) {
        timers.delete(timer)
        timer.run()
      }
  }
  return { clock, advance }
}

const agent: ToolCall = {
  id: 'agent',
  kind: 'other',
  target: 'Agent',
  detail: 'Find tests',
  omittedDetailBytes: 0,
  state: 'running',
}

it('sends the start and the end at once, and between them at most one update in 10 seconds with the newest progress', () => {
  const sent: ToolCall[] = []
  const { clock, advance } = fakeClock()
  const work = new ToolWork((tool) => sent.push(tool), clock)
  const progress = (steps: number, activity: string | null) => ({
    steps,
    activity,
    startedAt: 1_000,
    endedAt: null,
  })
  work.start(agent, 'task', true)
  expect(sent).toEqual([{ ...agent, progress: progress(0, null) }])
  advance(1_000)
  work.report('task', 1, 'Reading a.ts')
  advance(3_000)
  work.report('task', 3, 'Running npm test')
  advance(5_999)
  expect(sent).toHaveLength(1)
  advance(1)
  expect(sent).toEqual([
    { ...agent, progress: progress(0, null) },
    { ...agent, progress: progress(3, 'Running npm test') },
  ])
  // A quiet interval passed, so the next change goes at once.
  advance(15_000)
  work.report('task', 4, 'Reading b.ts')
  expect(sent.at(-1)).toEqual({
    ...agent,
    progress: progress(4, 'Reading b.ts'),
  })
  advance(1_000)
  work.report('task', 6, 'Reading c.ts')
  advance(1_000)
  work.end('agent', 'done')
  expect(sent.slice(3)).toEqual([
    {
      ...agent,
      state: 'done',
      progress: { ...progress(6, 'Reading c.ts'), endedAt: 28_000 },
    },
  ])
  advance(10_000)
  expect(sent).toHaveLength(4)
})

it('never ends a progress before its start', () => {
  const sent: ToolCall[] = []
  const work = new ToolWork((tool) => sent.push(tool), fakeClock().clock)
  work.start(agent, 'task', true)
  work.end('agent', 'stopped', 500)
  expect(sent.at(-1)?.progress).toEqual({
    steps: 0,
    activity: null,
    startedAt: 1_000,
    endedAt: 1_000,
  })
})
