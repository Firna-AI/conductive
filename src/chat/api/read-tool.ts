import type { ToolCall } from '../../shared/generated/ToolCall'
import type { ToolProgress } from '../../shared/generated/ToolProgress'
import { nullable, oneOf, record, safeCount, text } from './json'

const readToolKind = oneOf<ToolCall['kind']>({
  read: true,
  search: true,
  create: true,
  edit: true,
  run: true,
  computer: true,
  other: true,
})
const readToolState = oneOf<ToolCall['state']>({
  running: true,
  done: true,
  stopped: true,
  failed: true,
})

/** The progress of a call, or none. A progress never makes a call unreadable. */
function readProgress(value: unknown): { progress?: ToolProgress } {
  if (value === undefined) return {}
  try {
    const source = record(value, 'progress')
    return {
      progress: {
        steps: safeCount(source.steps),
        activity: nullable(text)(source.activity),
        startedAt: safeCount(source.startedAt),
        endedAt: nullable(safeCount)(source.endedAt),
      },
    }
  } catch {
    return {}
  }
}

/** A tool call of a turn, with the size of the output that its detail left out. */
export function readTool(value: unknown): ToolCall {
  const source = record(value, 'tool')
  return {
    id: text(source.id),
    kind: readToolKind(source.kind),
    target: text(source.target),
    detail: nullable(text)(source.detail),
    omittedDetailBytes: safeCount(source.omittedDetailBytes),
    state: readToolState(source.state),
    ...readProgress(source.progress),
  }
}
