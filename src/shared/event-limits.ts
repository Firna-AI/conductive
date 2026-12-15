import type { RunnerEvent } from './generated/RunnerEvent'
import type { ToolCall } from './generated/ToolCall'
import {
  TOOL_ACTIVITY_MAX_BYTES,
  TOOL_DETAIL_MAX_BYTES,
  TURN_COMPLETED_FILES_MAX_BYTES,
  TURN_COMPLETED_MAX_FILES,
} from './chat-events'

const encoder = new TextEncoder()

export function jsonBytes(value: unknown): number {
  return encoder.encode(JSON.stringify(value)).byteLength
}

/** Lone UTF-16 surrogates become U+FFFD before a count or a cut. */
function normalized(text: string): string {
  return text.replace(/[\uD800-\uDFFF]/gu, '\uFFFD')
}

/** The length of the longest prefix whose JSON fits the limit. */
function prefixLength(text: string, limit: number): number {
  if (jsonBytes(text) <= limit) return text.length
  let bytes = 2
  let end = 0
  for (const point of text) {
    const next = jsonBytes(point) - 2
    if (bytes + next > limit) break
    bytes += next
    end += point.length
  }
  return end
}

function toolDetail(detail: string | null) {
  if (detail === null) return { detail, omittedDetailBytes: 0 }
  const source = normalized(detail)
  const end = prefixLength(source, TOOL_DETAIL_MAX_BYTES)
  return {
    detail: source.slice(0, end),
    omittedDetailBytes: encoder.encode(source.slice(end)).byteLength,
  }
}

/**
 * Keeps the longest prefix of the activity of a progress that fits
 * TOOL_ACTIVITY_MAX_BYTES, with no count. Apply it only after the filters.
 */
export function boundToolActivity(tool: ToolCall): ToolCall {
  const { progress } = tool
  if (!progress || progress.activity === null) return tool
  const source = normalized(progress.activity)
  return {
    ...tool,
    progress: {
      ...progress,
      activity: source.slice(0, prefixLength(source, TOOL_ACTIVITY_MAX_BYTES)),
    },
  }
}

function uniquePaths<T extends { path: string }>(items: readonly T[]): T[] {
  const paths = new Set<string>()
  return items.filter(({ path }) => {
    if (paths.has(path)) return false
    paths.add(path)
    return true
  })
}

/** Apply excerpts only after complete-source secret filtering. */
export function boundChatEvent(event: RunnerEvent): RunnerEvent {
  if (event.type === 'tool.updated') {
    const excerpt = toolDetail(event.tool.detail)
    return {
      ...event,
      tool: boundToolActivity({
        ...event.tool,
        ...excerpt,
        omittedDetailBytes:
          event.tool.omittedDetailBytes + excerpt.omittedDetailBytes,
      }),
    }
  }
  if (event.type !== 'turn.completed') return event
  const all = uniquePaths(event.files)
  const files: typeof all = []
  let bytes = 2
  for (const file of all) {
    const next = jsonBytes(file) + (files.length ? 1 : 0)
    if (
      files.length === TURN_COMPLETED_MAX_FILES ||
      bytes + next > TURN_COMPLETED_FILES_MAX_BYTES
    )
      break
    files.push(file)
    bytes += next
  }
  return {
    ...event,
    files,
    omittedFileCount: event.omittedFileCount + all.length - files.length,
  }
}
