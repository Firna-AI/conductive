import type { HttpFetch } from '../env'
import { HttpError } from '../http'
import { chatGptEditBody } from './image-edit-body'
import { imageError } from './image-errors'
import type { ImageInput, ImageUpload } from './image-input'

function fields(input: ImageInput) {
  return {
    model: input.model,
    background: 'opaque',
    prompt: input.prompt,
    size: input.size,
    quality: input.quality,
  }
}

function fieldPart(name: string, value: string, boundary: string): Uint8Array {
  return new TextEncoder().encode(
    `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`,
  )
}

function apiEditBody(
  input: ImageInput,
  boundary: string,
  signal: AbortSignal,
): ReadableStream<Uint8Array> {
  const body = (async function* () {
    const values = fields(input)
    for (const [name, value] of Object.entries(values))
      yield fieldPart(name, value, boundary)
    let index = 0
    for await (const reference of input.upload.references()) {
      signal.throwIfAborted()
      yield new TextEncoder().encode(
        `--${boundary}\r\nContent-Disposition: form-data; name="image[]"; filename="reference-${++index}.${reference.kind}"\r\nContent-Type: image/${reference.kind}\r\n\r\n`,
      )
      for await (const chunk of reference.body) {
        signal.throwIfAborted()
        yield chunk
      }
      yield new TextEncoder().encode('\r\n')
    }
    yield new TextEncoder().encode(`--${boundary}--\r\n`)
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

export function imageRequest(
  base: string,
  input: ImageInput,
  headers: Headers,
  signal: AbortSignal,
): Request {
  const edit = input.upload.hasReferences
  const init = {
    method: 'POST',
    redirect: 'manual' as const,
    headers,
    signal,
    duplex: 'half' as const,
  }
  if (!edit) {
    headers.set('Content-Type', 'application/json')
    return new Request(`${base}/generations`, {
      ...init,
      body: JSON.stringify(fields(input)),
    })
  }
  const boundary = `conductive-image-${crypto.randomUUID()}`
  headers.set('Content-Type', `multipart/form-data; boundary=${boundary}`)
  return new Request(`${base}/edits`, {
    ...init,
    body: apiEditBody(input, boundary, signal),
  })
}

export function chatGptImageRequest(
  base: string,
  input: ImageInput,
  headers: Headers,
  signal: AbortSignal,
): Request {
  const edit = input.upload.hasReferences
  headers.set('Content-Type', 'application/json')
  const init = {
    method: 'POST',
    redirect: 'manual',
    duplex: 'half',
    headers,
    signal,
    body: edit ? chatGptEditBody(input, signal) : JSON.stringify(fields(input)),
  } as const
  return new Request(`${base}/${edit ? 'edits' : 'generations'}`, init)
}

export async function fetchImageUpstream(
  fetch: HttpFetch,
  request: Request,
  upload?: ImageUpload,
) {
  if (request.signal.aborted) throw imageError('image_upstream_unavailable')
  try {
    const response = await fetch(request)
    if (request.signal.aborted) {
      void response.body?.cancel().catch(() => undefined)
      throw imageError('image_upstream_unavailable')
    }
    return response
  } catch (error) {
    if (upload?.failure) {
      upload.abort(upload.failure)
      throw upload.failure
    }
    if (error instanceof HttpError) throw error
    throw imageError('image_upstream_unavailable')
  }
}

/** Every paid image attempt checks its original caller immediately before fetch. */
export async function dispatchImage(
  fetch: HttpFetch,
  request: Request,
  confirmTurn: () => Promise<void>,
  upload?: ImageUpload,
): Promise<Response> {
  await confirmTurn()
  return fetchImageUpstream(fetch, request, upload)
}
