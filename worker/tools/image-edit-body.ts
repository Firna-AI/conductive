import type { ImageInput } from './image-input'

// Multiples of three keep base64 padding at the end of each reference.
const REFERENCE_CHUNK_BYTES = 24 * 1024

async function* editParts(
  fields: object,
  references: ImageInput['references'],
  signal: AbortSignal,
) {
  const encoder = new TextEncoder()
  yield encoder.encode(JSON.stringify(fields).slice(0, -1) + ',"images":[')
  for (const [index, { file, kind }] of references.entries()) {
    const comma = index === 0 ? '' : ','
    yield encoder.encode(
      comma + '{"image_url":"data:image/' + kind + ';base64,',
    )
    for (let offset = 0; offset < file.size; offset += REFERENCE_CHUNK_BYTES) {
      signal.throwIfAborted()
      const chunk = file.slice(offset, offset + REFERENCE_CHUNK_BYTES)
      const bytes = new Uint8Array(await chunk.arrayBuffer())
      signal.throwIfAborted()
      yield encoder.encode(btoa(String.fromCharCode(...bytes)))
    }
    yield encoder.encode('"}')
  }
  yield encoder.encode(']}')
}

/** Encode the ChatGPT edit from the retained blobs as the upstream reads it. */
export function chatGptEditBody(
  fields: object,
  references: ImageInput['references'],
  signal: AbortSignal,
): ReadableStream<Uint8Array> {
  const parts = editParts(fields, references, signal)
  return new ReadableStream(
    {
      async pull(controller) {
        signal.throwIfAborted()
        const part = await parts.next()
        if (part.done) controller.close()
        else controller.enqueue(part.value)
      },
      async cancel() {
        await parts.return(undefined)
      },
    },
    { highWaterMark: 0 },
  )
}
