/** One server-sent event of a streamed Instabox command. */
export interface FakeInstaboxEvent {
  readonly event: 'stdout' | 'stderr' | 'exit' | 'error'
  readonly data: unknown
}

/**
 * A streamed command reply. `chunkBytes` splits the body into small reads,
 * so a test covers events that cross chunk boundaries.
 */
export function fakeInstaboxEvents(
  events: readonly FakeInstaboxEvent[],
  chunkBytes = 0,
): Response {
  const text = [
    ': ping\n\n',
    ...events.map(
      (event) =>
        `event: ${event.event}\ndata: ${JSON.stringify(event.data)}\n\n`,
    ),
  ].join('')
  const bytes = new TextEncoder().encode(text)
  let cursor = 0
  return new Response(
    new ReadableStream<Uint8Array>({
      pull(controller) {
        if (cursor === bytes.byteLength) {
          controller.close()
          return
        }
        const end = Math.min(
          bytes.byteLength,
          cursor + (chunkBytes || bytes.byteLength),
        )
        controller.enqueue(bytes.subarray(cursor, end))
        cursor = end
      },
    }),
    { headers: { 'Content-Type': 'text/event-stream' } },
  )
}

/** The streamed reply of a helper that prints its start line and exits. */
export function fakeHelperEvents(
  stdout = '',
  exitCode = 0,
  chunkBytes = 0,
): Response {
  return fakeInstaboxEvents(
    [
      { event: 'stdout', data: { data: `{"pid":4321}\n${stdout}` } },
      { event: 'exit', data: { exitCode, timedOut: false } },
    ],
    chunkBytes,
  )
}

/** The JSON error body of a failed Instabox request. */
export function fakeInstaboxError(
  status: number,
  code: string,
  message: string,
  retry: number | null = null,
): Response {
  const headers = new Headers()
  if (retry !== null) headers.set('Retry-After', String(retry))
  return Response.json(
    { error: { code, message, requestId: 'req_fake', retryable: false } },
    { status, headers },
  )
}
