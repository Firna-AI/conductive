import type { ToolCall } from './generated/ToolCall'
import type { FilterText } from './output-fields'

/**
 * Filters the shown text of a tool call: its target, its detail, and the
 * activity of its progress. The identity, the state, and each count stay.
 */
export function filterTool(tool: ToolCall, text: FilterText): ToolCall {
  const { progress } = tool
  return {
    ...tool,
    target: text(tool.target),
    detail: tool.detail === null ? null : text(tool.detail),
    ...(progress && progress.activity !== null
      ? { progress: { ...progress, activity: text(progress.activity) } }
      : {}),
  }
}
