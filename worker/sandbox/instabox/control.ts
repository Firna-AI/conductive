import type { HttpFetch } from '../../env'
import type { HttpError } from '../../http'
import {
  BodyBudgetExceeded,
  readBoundedBody,
  readBoundedJson,
} from '../../http/bounded-body'
import { ProviderError } from '../errors'
import {
  CONTROL_BUDGET,
  overflowError,
  responseOverflow,
} from '../machine/budgets'
import { instaboxError } from './errors'
import { INSTABOX_API_ORIGIN } from './identity'
import { instaboxRoute, type InstaboxRoute } from './routes'

export interface InstaboxRequest {
  readonly body?: unknown
  readonly query?: URLSearchParams
  readonly headers?: Readonly<Record<string, string>>
  readonly idempotencyKey?: string
  readonly confirmDelete?: string
  readonly timeoutMs?: number
  /** Error statuses that the caller reads itself, such as 416 of a range. */
  readonly acceptStatuses?: readonly number[]
}

export interface InstaboxReply {
  readonly value: unknown
  readonly headers: Headers
  readonly status: number
}

/** The deadline of a request without its own `timeoutMs`. */
export const REQUEST_TIMEOUT_MS = 30_000

/** Sends the requests of the fixed route list to the fixed API origin. */
export class InstaboxControl {
  private readonly key: string
  private readonly fetch: HttpFetch

  constructor(key: string, fetch: HttpFetch) {
    this.key = key
    this.fetch = fetch
  }

  /** The raw reply of a request with a successful status. */
  async send(
    route: InstaboxRoute,
    options: InstaboxRequest = {},
    overflow: 'sandbox' | 'command' = 'sandbox',
  ): Promise<{ response: Response; signal: AbortSignal }> {
    const { method, path } = instaboxRoute(route)
    const url = new URL(path, INSTABOX_API_ORIGIN)
    if (options.query) url.search = options.query.toString()
    const signal = AbortSignal.timeout(options.timeoutMs ?? REQUEST_TIMEOUT_MS)
    const headers = new Headers(options.headers)
    if (!headers.has('Accept')) headers.set('Accept', 'application/json')
    if (options.body !== undefined)
      headers.set('Content-Type', 'application/json')
    if (options.idempotencyKey !== undefined)
      headers.set('Idempotency-Key', options.idempotencyKey)
    if (options.confirmDelete !== undefined)
      headers.set('X-Confirm-Delete', options.confirmDelete)
    headers.set('X-API-Key', this.key)
    let response: Response
    try {
      response = await this.fetch(
        new Request(url, {
          method,
          headers,
          body:
            options.body === undefined
              ? undefined
              : JSON.stringify(options.body),
          redirect: 'manual',
          signal,
        }),
      )
    } catch {
      throw new ProviderError('unavailable', 503)
    }
    if (!response.ok && !options.acceptStatuses?.includes(response.status))
      throw await failure(response, overflow)
    return { response, signal }
  }

  /** A JSON reply within the 1 MiB control budget. */
  async json(
    route: InstaboxRoute,
    options: InstaboxRequest = {},
  ): Promise<InstaboxReply> {
    const { response, signal } = await this.send(route, options)
    let value: unknown = null
    try {
      if (response.status === 204) {
        if (response.body) await readBoundedBody(response.body, CONTROL_BUDGET)
      } else value = await readBoundedJson(response.body, CONTROL_BUDGET)
    } catch (error) {
      if (error instanceof BodyBudgetExceeded)
        return responseOverflow('sandbox')
      if (signal.aborted) throw new ProviderError('unavailable', 503)
      throw new ProviderError('invalid_response', 502)
    }
    return { value, headers: response.headers, status: response.status }
  }
}

/**
 * The typed error of a reply with an error status. The status keeps its
 * error when the body stalls or breaks. An oversized body gives the
 * overflow error of its budget.
 */
async function failure(
  response: Response,
  overflow: 'sandbox' | 'command' = 'sandbox',
): Promise<ProviderError | HttpError> {
  let value: unknown = null
  try {
    value = await readBoundedJson(response.body, CONTROL_BUDGET)
  } catch (error) {
    if (error instanceof BodyBudgetExceeded) return overflowError(overflow)
  }
  return instaboxError(response, value)
}
