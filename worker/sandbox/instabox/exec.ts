import { HttpError, isRecord } from '../../http'
import { ProviderError } from '../errors'
import type { ResponseBudget } from '../machine/budgets'
import { deadlineResponse } from '../machine/deadline-response'
import type { InstaboxContext } from './context'
import { codedError, invalidResponse } from './errors'
import { serverEvents } from './sse'

/** One command. Each command asks Instabox to keep no record of its output. */
export interface ExecInput {
  readonly cmd?: string
  readonly argv?: readonly string[]
  readonly stdin?: string
  readonly cwd?: string
  readonly timeoutSeconds: number
}

export type ExecEvent =
  | { kind: 'output'; stream: 'stdout' | 'stderr'; text: string }
  | { kind: 'exit'; exitCode: number; timedOut: boolean; exited: boolean }

function request(input: ExecInput) {
  return {
    body: { ...input, noHistory: true },
    timeoutMs: (input.timeoutSeconds + 10) * 1000,
  }
}

function exit(value: unknown): Extract<ExecEvent, { kind: 'exit' }> {
  if (
    !isRecord(value) ||
    typeof value.exitCode !== 'number' ||
    !Number.isSafeInteger(value.exitCode) ||
    typeof value.timedOut !== 'boolean' ||
    (value.signal !== undefined && typeof value.signal !== 'string')
  )
    return invalidResponse()
  return {
    kind: 'exit',
    exitCode: value.exitCode,
    timedOut: value.timedOut,
    exited: !value.timedOut && value.signal === undefined,
  }
}

/**
 * Runs a command with its output as server-sent events, so no stream is cut
 * at 1 MiB. The budget counts every byte of the stream.
 */
export async function* streamExec(
  context: InstaboxContext,
  machine: string,
  input: ExecInput,
  budget: ResponseBudget,
): AsyncGenerator<ExecEvent> {
  const overflow = budget.kind === 'command' ? 'command' : 'sandbox'
  const { response, signal } = await context.control.send(
    { operation: 'exec', machineId: machine },
    { ...request(input), headers: { Accept: 'text/event-stream' } },
    overflow,
  )
  if (!response.headers.get('Content-Type')?.startsWith('text/event-stream')) {
    await response.body?.cancel().catch(() => undefined)
    return invalidResponse()
  }
  let ended = false
  try {
    for await (const event of serverEvents(
      deadlineResponse(response, signal).body,
      budget,
    )) {
      if (ended) return invalidResponse()
      if (event.event === 'stdout' || event.event === 'stderr') {
        if (!isRecord(event.data) || typeof event.data.data !== 'string')
          return invalidResponse()
        yield { kind: 'output', stream: event.event, text: event.data.data }
      } else if (event.event === 'exit') {
        ended = true
        yield exit(event.data)
      } else if (event.event === 'error')
        throw codedError(isRecord(event.data) ? event.data.error : null)
    }
  } catch (error) {
    if (error instanceof ProviderError || error instanceof HttpError)
      throw error
    throw new ProviderError('unavailable', 503)
  }
  // A stream that ends without its exit lost the command, which Instabox kills.
  if (!ended) throw new ProviderError('unavailable', 503)
}

/** Runs a short command whose output fits a plain JSON reply. */
export async function plainExec(
  context: InstaboxContext,
  machine: string,
  input: ExecInput,
): Promise<{ exitCode: number; timedOut: boolean; stdout: string }> {
  const reply = await context.control.json(
    { operation: 'exec', machineId: machine },
    request(input),
  )
  const result = exit(reply.value)
  if (!isRecord(reply.value) || typeof reply.value.stdout !== 'string')
    return invalidResponse()
  return { ...result, stdout: reply.value.stdout }
}
