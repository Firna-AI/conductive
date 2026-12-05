import { MACHINE_PATHS } from '../../src/shared/agent-tools'
import { IMAGE_REQUEST_MAX_BYTES } from '../../src/shared/agent-images'
import {
  FEEDBACK_BODY_MAX_BYTES,
  FEEDBACK_PATH,
} from '../../src/shared/feedback'
import type { AppEnv } from '../env'
import { GITHUB_WEBHOOK_BODY_BYTES } from '../github/webhook'
import { hostSurface } from '../hosts'
import { errorResponse, HttpError, privateResponse } from '../http'
import { gatewayPath } from '../model-gateway/paths'
import { desktopCors } from '../security/desktop-origin'
import { rawUploadRoute } from './raw-upload-routes'
import { attachmentTooLarge } from '../chat/attachment-record'

function requestBodyBudget(request: Request, machineOrigin?: string): number {
  const url = new URL(request.url)
  if (request.method === 'POST' && url.origin === machineOrigin) {
    if (gatewayPath(url.pathname)) return 100_000_000
    if (url.pathname === MACHINE_PATHS.githubWebhook)
      return GITHUB_WEBHOOK_BODY_BYTES
    if (url.pathname === MACHINE_PATHS.generateImage)
      return IMAGE_REQUEST_MAX_BYTES
  }
  return 1_000_000
}

/** Bound each body's stream before dispatch, including readers added later. */
async function withRequestBodyLimit(
  request: Request,
  budget: number,
  handle: (request: Request) => Promise<Response>,
  oversized: () => HttpError = oversizedRequest,
): Promise<Response> {
  if (!request.body) return handle(request)
  if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
    void request.body.cancel().catch(() => undefined)
    const headers = new Headers(request.headers)
    headers.delete('Content-Length')
    headers.delete('Transfer-Encoding')
    return handle(
      new Request(request.url, {
        method: request.method,
        headers,
        redirect: request.redirect,
        signal: request.signal,
      }),
    )
  }
  const reader = request.body.getReader()
  let size = 0
  let finished = false
  let exceeded = false
  const cancel = (reason?: unknown) => {
    if (finished) return
    finished = true
    void reader
      .cancel(reason)
      .catch(() => undefined)
      .then(() => reader.releaseLock())
  }
  const body = new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        try {
          const { done, value } = await reader.read()
          if (finished) return
          if (done) {
            finished = true
            reader.releaseLock()
            controller.close()
            return
          }
          if (value.byteLength > budget - size) {
            exceeded = true
            const error = oversized()
            controller.error(error)
            cancel(error)
            return
          }
          size += value.byteLength
          controller.enqueue(value)
        } catch (error) {
          if (finished) return
          finished = true
          reader.releaseLock()
          controller.error(error)
        }
      },
      cancel,
    },
    { highWaterMark: 0 },
  )
  try {
    const init = { body, duplex: 'half' as const }
    const response = await handle(new Request(request, init))
    if (exceeded) {
      void response.body?.cancel().catch(() => undefined)
      throw oversized()
    }
    return response
  } catch (error) {
    if (exceeded) throw oversized()
    throw error
  }
}

export function requestBodyEntry(
  handle: (
    request: Request,
    env?: AppEnv,
    context?: Pick<ExecutionContext, 'waitUntil'>,
  ) => Promise<Response>,
) {
  return async (
    request: Request,
    env?: AppEnv,
    context?: Pick<ExecutionContext, 'waitUntil'>,
  ): Promise<Response> => {
    try {
      const raw =
        env && hostSurface(request, env) === 'app' && rawUploadRoute(request)
      const feedback =
        env &&
        hostSurface(request, env) === 'app' &&
        request.method === 'POST' &&
        new URL(request.url).pathname === FEEDBACK_PATH
      return await withRequestBodyLimit(
        request,
        raw
          ? raw.maxBytes
          : feedback
            ? FEEDBACK_BODY_MAX_BYTES
            : requestBodyBudget(request, env?.MACHINE_ORIGIN),
        (bounded) => handle(bounded, env, context),
        raw ? attachmentTooLarge : oversizedRequest,
      )
    } catch (error) {
      const response = privateResponse(errorResponse(error, request))
      return env &&
        error instanceof HttpError &&
        ['body_too_large', 'attachment_too_large'].includes(error.code) &&
        hostSurface(request, env) === 'app' &&
        new URL(request.url).pathname.startsWith('/api/')
        ? desktopCors(request, response)
        : response
    }
  }
}

function oversizedRequest(): HttpError {
  return new HttpError(
    413,
    'body_too_large',
    'The request is too large. Send less data.',
  )
}
