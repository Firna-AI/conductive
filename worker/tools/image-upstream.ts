import type { HttpFetch } from '../env'
import { imageError } from './image-errors'
import type { ImageInput } from './image-input'

export function imageRequest(
  base: string,
  input: ImageInput,
  headers: Headers,
  signal: AbortSignal,
): Request {
  const fields = {
    model: 'gpt-image-2',
    background: 'opaque',
    prompt: input.prompt,
    size: input.size,
    quality: input.quality,
  }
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

export async function fetchImageUpstream(fetch: HttpFetch, request: Request) {
  if (request.signal.aborted) throw imageError('image_upstream_unavailable')
  try {
    return await fetch(request)
  } catch {
    throw imageError('image_upstream_unavailable')
  }
}
