import { expect, it } from 'vitest'
import type { RunnerEvent } from './generated/RunnerEvent'
import { boundChatEvent } from './event-limits'

it('retains earlier omission counts when bounding an older runner excerpt again', () => {
  const tool: RunnerEvent = {
    type: 'tool.updated',
    sessionId: 'session',
    turnId: 'turn',
    tool: {
      id: 'tool',
      kind: 'run',
      target: 'test',
      detail: 'kept',
      omittedDetailBytes: 7,
      state: 'done',
    },
  }
  const completed: RunnerEvent = {
    type: 'turn.completed',
    sessionId: 'session',
    turnId: 'turn',
    state: 'finished',
    durationMs: 0,
    files: [{ path: 'kept.ts', change: 'modified', added: 1, removed: 0 }],
    omittedFileCount: 9,
    userMessageIds: [],
  }
  expect(boundChatEvent(tool)).toEqual(tool)
  expect(boundChatEvent(completed)).toEqual(completed)
  expect(
    boundChatEvent({
      ...tool,
      tool: { ...tool.tool, detail: 'x'.repeat(65_535) },
    }),
  ).toEqual({
    ...tool,
    tool: { ...tool.tool, detail: 'x'.repeat(65_534), omittedDetailBytes: 8 },
  })
  const files = Array.from({ length: 201 }, (_, index) => ({
    path: `file-${index}`,
    change: 'modified' as const,
    added: 1,
    removed: 0,
  }))
  expect(boundChatEvent({ ...completed, files })).toEqual({
    ...completed,
    files: files.slice(0, 200),
    omittedFileCount: 10,
  })
})

it('keeps the longest activity prefix within 256 bytes of JSON, with no omission count', () => {
  const progress = { steps: 2, activity: null, startedAt: 10, endedAt: null }
  const agent: RunnerEvent = {
    type: 'tool.updated',
    sessionId: 'session',
    turnId: 'turn',
    tool: {
      id: 'agent',
      kind: 'other',
      target: 'Agent',
      detail: null,
      omittedDetailBytes: 0,
      state: 'running',
      progress,
    },
  }
  const withActivity = (activity: string | null) => ({
    ...agent,
    tool: { ...agent.tool, progress: { ...progress, activity } },
  })
  expect(boundChatEvent(agent)).toEqual(agent)
  expect(
    ['\n'.repeat(125) + '😀"tail', '\n'.repeat(126) + '😀', 'a\uD800b'].map(
      (activity) => boundChatEvent(withActivity(activity)),
    ),
  ).toEqual(
    ['\n'.repeat(125) + '😀', '\n'.repeat(126), 'a�b'].map(withActivity),
  )
})
