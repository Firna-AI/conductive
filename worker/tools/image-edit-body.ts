import type { ImageInput } from './image-input'

const BASE64_CHUNK_BYTES = 24 * 1024

function encode(bytes: Uint8Array): Uint8Array {
  let binary = ''
  for (let offset = 0; offset < bytes.byteLength; offset += 32 * 1024)
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 32 * 1024))
  return new TextEncoder().encode(btoa(binary))
}

async function* base64(body: AsyncIterable<Uint8Array>, signal: AbortSignal) {
  let carry = new Uint8Array(0)
  for await (const chunk of body) {
    signal.throwIfAborted()
    const input =
      carry.byteLength === 0
        ? chunk
        : (() => {
            const combined = new Uint8Array(carry.byteLength + chunk.byteLength)
            combined.set(carry)
            combined.set(chunk, carry.byteLength)
            return combined
          })()
    let offset = 0
    const complete = input.byteLength - (input.byteLength % 3)
    while (offset < complete) {
      const size = Math.min(BASE64_CHUNK_BYTES, complete - offset)
      yield encode(input.subarray(offset, offset + size))
      offset += size
    }
    carry = input.slice(offset)
  }
  if (carry.byteLength > 0) yield encode(carry)
}

/** Stream the Codex JSON edit body from the route's reference parts. */
export function chatGptEditBody(
  input: ImageInput,
  signal: AbortSignal,
): ReadableStream<Uint8Array> {
  const body = (async function* () {
    const encoder = new TextEncoder()
    yield encoder.encode(
      JSON.stringify({
        model: input.model,
        background: 'opaque',
        prompt: input.prompt,
        size: input.size,
        quality: input.quality,
      }).slice(0, -1) + ',"images":[',
    )
    let index = 0
    for await (const reference of input.upload.references()) {
      signal.throwIfAborted()
      if (index++ > 0) yield encoder.encode(',')
      yield encoder.encode(`{"image_url":"data:image/${reference.kind};base64,`)
      for await (const chunk of base64(reference.body, signal)) yield chunk
      yield encoder.encode('"}')
    }
    yield encoder.encode(']}')
  })()
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const next = await body.next()
      if (next.done) controller.close()
      else controller.enqueue(next.value)
    },
    async cancel() {
      await body.return(undefined)
    },
  })
}
