import { ProviderError } from '../errors'

/**
 * Wraps a successful reply whose body the caller reads later. A body read
 * that the request deadline aborts fails with `unavailable`, status 503.
 */
export function deadlineResponse(
  response: Response,
  signal: AbortSignal,
): Response {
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
