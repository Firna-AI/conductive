import { isRecord } from '../../http'
import { BodyBudgetExceeded, readBoundedJson } from '../../http/bounded-body'
import { ProviderError } from '../errors'
import type { HttpFetch } from '../../env'
import type { SandboxFileInfo } from '../provider'
import {
  CONTROL_BUDGET,
  ResponseBudget,
  responseOverflow,
} from '../machine/budgets'
import type { E2bContext } from './context'
import { invalidResponse } from './errors'
import { envdError } from './envd-errors'
import { envdRoute, type EnvdRoute, type EnvdUser } from './envd-routes'
import { sandboxSegment, secretToken } from '../machine/identity'
import { readSandbox } from './parsers'

export class EnvdSession {
  private readonly origin: string
  private readonly token: string
  private readonly fetch: HttpFetch

  constructor(origin: string, token: string, fetch: HttpFetch) {
    this.origin = origin
    this.token = token
    this.fetch = fetch
  }

  async send(
    route: EnvdRoute,
    budget: ResponseBudget,
    options: {
      user?: EnvdUser
      body?: BodyInit
      headers?: Record<string, string>
      timeoutMs?: number
    } = {},
  ): Promise<Response> {
    const user = options.user ?? 'root'
    const { method, path } = envdRoute(route, user)
    const signal = AbortSignal.timeout(options.timeoutMs ?? 65_000)
    let response: Response
    try {
      const headers = new Headers({
        'X-Access-Token': this.token,
        Authorization: `Basic ${btoa(`${user}:`)}`,
        ...options.headers,
      })
      const init = {
        method,
        headers,
        body: options.body,
        redirect: 'manual' as const,
        signal,
        duplex: 'half' as const,
      }
      response = await this.fetch(new Request(new URL(path, this.origin), init))
    } catch {
      throw new ProviderError('unavailable', 503)
    }
    if (!response.ok) {
      let value: unknown = null
      try {
        value = await readBoundedJson(response.body, CONTROL_BUDGET)
      } catch (error) {
        if (error instanceof BodyBudgetExceeded)
          return responseOverflow(budget.kind)
      }
      throw envdError(response, value)
    }
    return deadlineResponse(response, signal)
  }

  async json(
    route: EnvdRoute,
    budget: ResponseBudget,
    options: { body?: Record<string, unknown>; user?: EnvdUser } = {},
  ): Promise<unknown> {
    const response = await this.send(route, budget, {
      user: options.user,
      body: JSON.stringify(options.body ?? {}),
      headers: {
        'Content-Type': 'application/json',
        'Connect-Protocol-Version': '1',
      },
    })
    const bytes = await budget.read(response.body, CONTROL_BUDGET)
    try {
      return JSON.parse(new TextDecoder().decode(bytes))
    } catch {
      return invalidResponse()
    }
  }

  read(
    path: string,
    budget: ResponseBudget,
    options: {
      user?: EnvdUser
      headers?: Record<string, string>
    } = {},
  ): Promise<Response> {
    return this.send({ operation: 'read', path }, budget, options)
  }

  readRange(
    path: string,
    offset: number,
    count: number,
    budget: ResponseBudget,
  ): Promise<Response> {
    return this.send({ operation: 'read', path }, budget, {
      headers: {
        Range: `bytes=${offset}-${offset + count - 1}`,
        'Accept-Encoding': 'identity',
      },
    })
  }

  async stat(
    path: string,
    budget: ResponseBudget,
    user: EnvdUser = 'root',
  ): Promise<SandboxFileInfo> {
    const value = await this.json({ operation: 'stat', path }, budget, {
      body: { path },
      user,
    })
    if (!isRecord(value) || !isRecord(value.entry) || value.entry.path !== path)
      return invalidResponse()
    const entry = value.entry
    const isDirectory = entry.type === 'FILE_TYPE_DIRECTORY' || entry.type === 2
    if (!isDirectory && entry.type !== 'FILE_TYPE_FILE' && entry.type !== 1)
      return invalidResponse()
    const raw = entry.size ?? 0
    const size =
      typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : raw
    if (!Number.isSafeInteger(size) || typeof size !== 'number' || size < 0)
      return invalidResponse()
    return { path, sizeBytes: size, isDirectory }
  }
}

function deadlineResponse(response: Response, signal: AbortSignal): Response {
  if (!response.body) return response
  const reader = response.body.getReader()
  return new Response(
    new ReadableStream<Uint8Array>(
      {
        async pull(controller) {
          try {
            const { done, value } = await reader.read()
            if (done) {
              reader.releaseLock()
              controller.close()
            } else controller.enqueue(value)
          } catch (error) {
            reader.releaseLock()
            controller.error(
              signal.aborted ? new ProviderError('unavailable', 503) : error,
            )
          }
        },
        async cancel(reason) {
          try {
            await reader.cancel(reason)
          } finally {
            reader.releaseLock()
          }
        },
      },
      { highWaterMark: 0 },
    ),
    {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    },
  )
}

export async function envdSession(
  context: E2bContext,
  id: string,
): Promise<EnvdSession> {
  const reply = await context.control.request({
    operation: 'get',
    sandboxId: id,
  })
  const sandbox = readSandbox(reply.value, id)
  if (sandbox.state !== 'ready') throw new ProviderError('conflict', 409)
  if (!isRecord(reply.value)) return invalidResponse()
  return new EnvdSession(
    `https://49983-${sandboxSegment(id)}.${context.domain}`,
    secretToken(reply.value.envdAccessToken),
    context.fetch,
  )
}
