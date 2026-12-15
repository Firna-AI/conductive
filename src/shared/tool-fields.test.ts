import { expect, it } from 'vitest'
import type { ToolCall } from './generated/ToolCall'
import { filterTool } from './tool-fields'

it('filters the target, the detail, and the activity of a call, and keeps its other fields', () => {
  const text = (value: string) => value.replaceAll('secret', '[redacted]')
  const tool: ToolCall = {
    id: 'secret-id',
    kind: 'other',
    target: 'secret target',
    detail: 'secret detail',
    omittedDetailBytes: 7,
    state: 'running',
  }
  const progress = { steps: 3, activity: null, startedAt: 20, endedAt: null }
  const shown = {
    ...tool,
    target: '[redacted] target',
    detail: '[redacted] detail',
  }
  expect([
    filterTool(tool, text),
    filterTool({ ...tool, detail: null, progress }, text),
    filterTool(
      { ...tool, progress: { ...progress, activity: 'secret' } },
      text,
    ),
  ]).toEqual([
    shown,
    { ...shown, detail: null, progress },
    { ...shown, progress: { ...progress, activity: '[redacted]' } },
  ])
})
