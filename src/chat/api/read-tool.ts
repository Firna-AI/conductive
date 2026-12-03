import type { ToolCall } from '../../shared/generated/ToolCall'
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
  }
}
