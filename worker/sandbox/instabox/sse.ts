import type { ResponseBudget } from '../machine/budgets'
import { invalidResponse } from './errors'

export interface ServerEvent {
  readonly event: string
  readonly data: unknown
}

/**
 * Reads server-sent events within the caller's byte budget. It counts each
 * received byte, ignores comments such as the 15-second pings, and parses
 * the JSON data of each event. Stopping early cancels the body.
 */
export async function* serverEvents(
  body: ReadableStream<Uint8Array> | null,
  budget: ResponseBudget,
): AsyncGenerator<ServerEvent> {
  if (!body) return invalidResponse()
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let event = ''
  let data: string[] = []
  try {
    while (true) {
      const chunk = await reader.read()
      if (chunk.done) break
      budget.add(chunk.value.byteLength)
      text += decoder.decode(chunk.value, { stream: true })
      let end = text.indexOf('\n')
      while (end >= 0) {
        const line = text.slice(0, end).replace(/\r$/, '')
        text = text.slice(end + 1)
        end = text.indexOf('\n')
        if (line === '') {
          if (data.length > 0)
            yield { event: event || 'message', data: parse(data) }
          event = ''
          data = []
        } else if (line.startsWith('event:')) event = field(line, 6)
        else if (line.startsWith('data:')) data.push(field(line, 5))
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}

function field(line: string, start: number): string {
  const value = line.slice(start)
  return value.startsWith(' ') ? value.slice(1) : value
}

function parse(lines: readonly string[]): unknown {
  try {
    return JSON.parse(lines.join('\n'))
  } catch {
    return invalidResponse()
  }
}
