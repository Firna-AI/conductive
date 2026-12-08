import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { deferred } from '../model-gateway/http.test-support'
import { createHarness, type TestHarness } from '../test-support/harness'
import {
  chatGptAccounts,
  imageForm,
  imageRouteFixture,
} from './image-route.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(() => harness.reset())
afterAll(() => harness.dispose())

it('answers at the deadline even when account discovery holds its reply', async () => {
  const fixture = await imageRouteFixture(harness)
  await fixture.connectChatGpt()
  const discovery = deferred<AbortSignal>()
  const metadata = deferred<Response>()
  fixture.egress.mockImplementationOnce((request) => {
    discovery.resolve(request.signal)
    return metadata.promise
  })

  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const reply = fixture.request()
  try {
    const signal = await Promise.race([
      discovery.promise,
      reply.then(() => {
        throw new Error('The image reply arrived before account discovery.')
      }),
    ])
    await vi.advanceTimersByTimeAsync(480_000)
    expect(signal.aborted).toBe(true)
    const expired = await Promise.race([reply, Promise.resolve('pending')])
    if (typeof expired === 'string')
      throw new Error('The reply still waits for account discovery.')
    expect(expired.status).toBe(502)
    expect(await expired.json()).toMatchObject({
      error: { code: 'image_upstream_unavailable' },
    })
    expect(fixture.egress).toHaveBeenCalledTimes(1)
  } finally {
    metadata.resolve(chatGptAccounts())
    await reply
    vi.useRealTimers()
  }
})

it('ends a stalled image body at the original deadline after account discovery', async () => {
  const fixture = await imageRouteFixture(harness)
  await fixture.connectChatGpt()
  const discovery = deferred<AbortSignal>()
  const metadata = deferred<Response>()
  const reading = deferred<void>()
  const cancelled = deferred<void>()
  let closeBody = () => {}
  fixture.egress.mockImplementationOnce((request) => {
    discovery.resolve(request.signal)
    return metadata.promise
  })
  fixture.egress.mockResolvedValueOnce(
    new Response(
      new ReadableStream<Uint8Array>(
        {
          start(controller) {
            closeBody = () => controller.close()
          },
          pull() {
            reading.resolve()
          },
          cancel() {
            closeBody = () => {}
            cancelled.resolve()
          },
        },
        { highWaterMark: 0 },
      ),
    ),
  )

  const caller = new AbortController()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const reply = fixture.request(imageForm(), { signal: caller.signal })
  const early = reply.then(() => {
    throw new Error('The image reply arrived before the deadline.')
  })
  try {
    const signal = await Promise.race([discovery.promise, early])
    await vi.advanceTimersByTimeAsync(479_999)
    expect(signal.aborted).toBe(false)
    metadata.resolve(chatGptAccounts())
    await Promise.race([reading.promise, early])
    expect(fixture.egress.mock.calls[1][0].signal.aborted).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    expect(fixture.egress.mock.calls[1][0].signal.aborted).toBe(true)
    const result = await reply
    expect(result.status).toBe(502)
    expect(await result.json()).toMatchObject({
      error: { code: 'image_upstream_unavailable' },
    })
    await cancelled.promise
  } finally {
    caller.abort()
    metadata.resolve(chatGptAccounts())
    closeBody()
    await reply
    vi.useRealTimers()
  }
})
