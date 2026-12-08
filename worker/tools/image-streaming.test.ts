import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { deferred } from '../model-gateway/http.test-support'
import { createHarness, type TestHarness } from '../test-support/harness'
import {
  imageForm,
  imageReply,
  imageRouteFixture,
  PNG,
  PROMPT,
} from './image-route.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(() => harness.reset())
afterAll(() => harness.dispose())

it('starts an edit upstream before the route body ends', async () => {
  const fixture = await imageRouteFixture(harness)
  const boundary = 'streaming-image-test'
  const encoder = new TextEncoder()
  const png = Buffer.from(PNG, 'base64')
  const requestPart = encoder.encode(
    `--${boundary}\r\nContent-Disposition: form-data; name="request"\r\n\r\n${JSON.stringify({ prompt: PROMPT })}\r\n--${boundary}\r\nContent-Disposition: form-data; name="reference"; filename="reference.png"\r\nContent-Type: image/png\r\n\r\n`,
  )
  const firstChunk = new Uint8Array(requestPart.byteLength + 8)
  firstChunk.set(requestPart)
  firstChunk.set(png.subarray(0, 8), requestPart.byteLength)
  const rest = new Uint8Array(png.byteLength - 8 + boundary.length + 8)
  rest.set(png.subarray(8))
  rest.set(encoder.encode(`\r\n--${boundary}--\r\n`), png.byteLength - 8)
  const upstreamStarted = deferred<void>()
  const releaseSource = deferred<void>()
  let controller: ReadableStreamDefaultController<Uint8Array> | undefined
  let ended = false
  const source = new ReadableStream<Uint8Array>({
    start(next) {
      controller = next
      next.enqueue(firstChunk)
    },
    cancel() {
      ended = true
    },
  })
  fixture.direct.mockImplementationOnce(async (request) => {
    const reader = request.body?.getReader()
    if (!reader) throw new Error('The upstream edit has no body.')
    const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
    let found = false
    while (!found) {
      const chunk = await reader.read()
      if (chunk.done) throw new Error('The upstream edit ended too early.')
      found = chunk.value.some(
        (_: number, index: number) =>
          index + signature.byteLength <= chunk.value.byteLength &&
          signature.every(
            (byte, offset) => chunk.value[index + offset] === byte,
          ),
      )
    }
    upstreamStarted.resolve()
    await releaseSource.promise
    for (;;) {
      const next = await reader.read()
      if (next.done) break
    }
    return imageReply()
  })
  const reply = fixture.request(source, {
    contentType: `multipart/form-data; boundary=${boundary}`,
  })
  await upstreamStarted.promise
  expect(fixture.direct).toHaveBeenCalledTimes(1)
  expect(ended).toBe(false)
  if (!controller) throw new Error('The route body has no source controller.')
  controller.enqueue(rest)
  controller.close()
  releaseSource.resolve()
  expect((await reply).status).toBe(200)
})

it('aborts the upstream edit when a later reference has a bad signature', async () => {
  const fixture = await imageRouteFixture(harness)
  let completed = false
  fixture.direct.mockImplementationOnce(async (request) => {
    await request.arrayBuffer()
    completed = true
    return imageReply()
  })
  const png = new Blob([Buffer.from(PNG, 'base64')], { type: 'image/png' })
  const invalid = new Blob(['not an image'], { type: 'image/png' })
  const reply = await fixture.request(
    imageForm({ prompt: PROMPT }, [png, invalid]),
  )
  expect(reply.status).toBe(400)
  expect(await reply.json()).toMatchObject({ error: { code: 'invalid_input' } })
  expect(fixture.direct).toHaveBeenCalledTimes(1)
  expect(completed).toBe(false)
})

it('refuses a reference that is not an image before reading the rest of it', async () => {
  const fixture = await imageRouteFixture(harness)
  let completed = false
  fixture.direct.mockImplementationOnce(async (request) => {
    await request.arrayBuffer()
    completed = true
    return imageReply()
  })
  const boundary = 'not-an-image-test'
  const encoder = new TextEncoder()
  const head = encoder.encode(
    `--${boundary}\r\nContent-Disposition: form-data; name="request"\r\n\r\n${JSON.stringify({ prompt: PROMPT })}\r\n--${boundary}\r\nContent-Disposition: form-data; name="reference"; filename="reference.png"\r\nContent-Type: image/png\r\n\r\n`,
  )
  const junk = new Uint8Array(64).fill(65)
  const first = new Uint8Array(head.byteLength + junk.byteLength)
  first.set(head)
  first.set(junk, head.byteLength)
  let cancelled = false
  // The part never ends: a route that waits for more bytes never answers.
  const source = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(first)
    },
    cancel() {
      cancelled = true
    },
  })
  const reply = await fixture.request(source, {
    contentType: `multipart/form-data; boundary=${boundary}`,
  })
  expect(reply.status).toBe(400)
  expect(await reply.json()).toMatchObject({ error: { code: 'invalid_input' } })
  expect(completed).toBe(false)
  expect(cancelled).toBe(true)
})
