import { expect, it, vi } from 'vitest'

import { parseAgentEvent } from './agent-events'
import { context } from './runner-fixtures.test-support'

const tool = {
  ...context,
  type: 'tool.updated',
  tool: {
    id: 'agent',
    kind: 'other',
    target: 'Agent',
    detail: 'Find the flaky test',
    omittedDetailBytes: 0,
    state: 'running',
  },
}
const progress = {
  steps: 14,
  activity: 'Reading src/app.ts',
  startedAt: 1_730_000_000_000,
  endedAt: null,
}

it('keeps a tool update without a progress that it cannot read, and warns once for each', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const unreadable: readonly unknown[] = [
    null,
    'running',
    [progress],
    ...[-1, 0.5, Number.MAX_SAFE_INTEGER + 1, '14', undefined].map((steps) => ({
      ...progress,
      steps,
    })),
    ...[7, undefined].map((activity) => ({ ...progress, activity })),
    ...[-1, 0.5, null, undefined].map((startedAt) => ({
      ...progress,
      startedAt,
    })),
    ...[-1, '1730000000001', undefined].map((endedAt) => ({
      ...progress,
      endedAt,
    })),
  ]
  try {
    expect(parseAgentEvent(tool)).toEqual(tool)
    expect(
      unreadable.map((value) =>
        parseAgentEvent({ ...tool, tool: { ...tool.tool, progress: value } }),
      ),
    ).toEqual(unreadable.map(() => tool))
    expect(warn.mock.calls).toEqual(
      unreadable.map(() => [
        expect.objectContaining({ kind: 'tool_progress_invalid' }),
      ]),
    )
  } finally {
    warn.mockRestore()
  }
})
