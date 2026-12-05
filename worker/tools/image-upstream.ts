import type { HttpFetch } from '../env'
import { chatGptEditBody } from './image-edit-body'
import { imageError } from './image-errors'
import type { ImageInput } from './image-input'

function imageFields(input: ImageInput) {
  return {
    model: 'gpt-image-2',
    background: 'opaque',
    prompt: input.prompt,
    size: input.size,
    quality: input.quality,
  }
}

export function imageRequest(
  base: string,
  input: ImageInput,
  headers: Headers,
  signal: AbortSignal,
): Request {
  const fields = imageFields(input)
  const init = { method: 'POST', redirect: 'manual' as const, headers, signal }
  if (input.references.length === 0) {
    headers.set('Content-Type', 'application/json')
    return new Request(`${base}/generations`, {
      ...init,
      body: JSON.stringify(fields),
    })
  }
  const form = new FormData()
  for (const [name, value] of Object.entries(fields)) form.set(name, value)
  input.references.forEach(({ file, kind }, index) => {
    form.append('image[]', file, `reference-${index + 1}.${kind}`)
  })
  return new Request(`${base}/edits`, { ...init, body: form })
}

export function chatGptImageRequest(
  base: string,
  input: ImageInput,
  headers: Headers,
  signal: AbortSignal,
): Request {
  const fields = imageFields(input)
  const edit = input.references.length > 0
  const body = edit
    ? chatGptEditBody(fields, input.references, signal)
    : JSON.stringify(fields)
  headers.set('Content-Type', 'application/json')
  const init = {
    method: 'POST',
    redirect: 'manual' as const,
    duplex: 'half' as const,
    headers,
    signal,
    body,
  }
  return new Request(`${base}/${edit ? 'edits' : 'generations'}`, init)
}

export async function fetchImageUpstream(fetch: HttpFetch, request: Request) {
  if (request.signal.aborted) throw imageError('image_upstream_unavailable')
  try {
    const response = await fetch(request)
    if (request.signal.aborted) {
      void response.body?.cancel().catch(() => undefined)
      throw imageError('image_upstream_unavailable')
    }
    return response
  } catch {
    throw imageError('image_upstream_unavailable')
  }
}

/** Every paid image attempt checks its original caller immediately before fetch. */
export async function dispatchImage(
  fetch: HttpFetch,
  request: Request,
  confirmTurn: () => Promise<void>,
): Promise<Response> {
  await confirmTurn()
  return fetchImageUpstream(fetch, request)
}
