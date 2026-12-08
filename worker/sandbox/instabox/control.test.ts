import { expect, it } from 'vitest'

import { instaboxFixture } from './client.test-support'

const fixture = instaboxFixture()

it('keeps only stable Instabox codes and retry seconds in typed errors', async () => {
  const { server, client } = await fixture()
  for (const [code, providerCode] of [
    ['no_capacity', 'no_capacity'],
    [server.apiKey, null],
  ] as const) {
    server.response = () =>
      Response.json(
        { error: { code, message: server.apiKey, retryAfterSeconds: 60 } },
        { status: 503 },
      )
    const result = client.get('sandbox-one')
    await expect(result).rejects.toMatchObject({
      kind: 'unavailable',
      status: 503,
      providerCode,
      retryAfterSeconds: 60,
    })
    await expect(result).rejects.not.toThrow(server.apiKey)
  }
})

it('bounds success and error replies at 1 MiB and cancels the first overflowing chunk', async () => {
  const { server, client } = await fixture()
  for (const status of [200, 503]) {
    let cancelled = 0
    const bytes = new Uint8Array(1_048_576).fill(32)
    bytes.set(new TextEncoder().encode('{"id":"sandbox-one"}'))
    server.response = () =>
      new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(bytes)
            controller.enqueue(new Uint8Array([32]))
          },
          cancel() {
            cancelled++
          },
        }),
        { status, headers: { 'Content-Length': '1' } },
      )
    await expect(client.get('sandbox-one')).rejects.toMatchObject({
      status: 502,
      code: 'sandbox_response_too_large',
      message: 'The cloud computer response is too large.',
    })
    expect(cancelled).toBe(1)
  }
})
