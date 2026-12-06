import { HttpError, isRecord } from '../http'
import { imageError } from './image-errors'
import { createImageUpload, type ImageUpload } from './image-upload'
import {
  MultipartReader,
  partName,
  type MultipartPart,
} from './image-multipart'

export type { ImageUpload } from './image-upload'

const PROMPT_CHARACTERS = 32_000
const DEFAULT_MODEL = 'gpt-image-2.6-sunburst' as const

type ImageModel = 'gpt-image-2.6-sunburst' | 'gpt-image-2.6-flare'
type ImageQuality = 'auto' | 'low' | 'medium' | 'high'

export interface ImageInput {
  prompt: string
  size: string
  quality: ImageQuality
  model: ImageModel
  resend: boolean
  upload: ImageUpload
}

function invalid(message: string): never {
  throw imageError('invalid_input', message)
}

function metadata(text: string): Omit<ImageInput, 'upload'> {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return invalid('Send valid image request fields.')
  }
  if (!isRecord(value)) return invalid('Send valid image request fields.')
  const prompt = value.prompt
  if (
    typeof prompt !== 'string' ||
    prompt.length === 0 ||
    prompt.length > 2 * PROMPT_CHARACTERS ||
    (prompt.length > PROMPT_CHARACTERS &&
      Array.from(prompt).length > PROMPT_CHARACTERS)
  )
    return invalid('Use a prompt of 1 to 32,000 characters.')
  const size = value.size === undefined ? 'auto' : value.size
  if (typeof size !== 'string' || !/^(auto|[1-9]\d*x[1-9]\d*)$/.test(size))
    return invalid('Use auto or a size such as 1024x1024.')
  const quality = value.quality === undefined ? 'auto' : value.quality
  if (
    quality !== 'auto' &&
    quality !== 'low' &&
    quality !== 'medium' &&
    quality !== 'high'
  )
    return invalid('Use auto, low, medium, or high quality.')
  const model = value.model === undefined ? DEFAULT_MODEL : value.model
  if (model !== 'gpt-image-2.6-sunburst' && model !== 'gpt-image-2.6-flare')
    return invalid('Use gpt-image-2.6-sunburst or gpt-image-2.6-flare.')
  const resend = value.resend === undefined ? false : value.resend
  if (typeof resend !== 'boolean')
    return invalid('Use a boolean resend marker.')
  return { prompt, size, quality, model, resend }
}

async function readRequestText(part: MultipartPart): Promise<string> {
  const chunks: Uint8Array[] = []
  let size = 0
  for await (const chunk of part.body()) {
    size += chunk.byteLength
    if (size > 256 * 1024) invalid('The request part is too large.')
    chunks.push(chunk)
  }
  const body = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    body.set(chunk, offset)
    offset += chunk.byteLength
  }
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(
      body,
    )
  } catch {
    return invalid('Send valid image request fields.')
  }
}

export async function readImageInput(
  request: Request,
  cancel: (reason: unknown) => void = () => undefined,
): Promise<ImageInput> {
  try {
    const contentType = request.headers.get('Content-Type') ?? ''
    const match = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i)
    const boundary = (match?.[1] ?? match?.[2])?.trim()
    if (
      !contentType.toLowerCase().startsWith('multipart/form-data') ||
      !boundary
    )
      invalid(
        'Send one request part and any reference files as multipart form data.',
      )
    const body = request.body
    if (!body) invalid('Send a multipart request body.')
    const multipart = new MultipartReader(
      body.getReader(),
      new TextEncoder().encode(boundary),
    )
    await multipart.start()
    const requestPart = await multipart.nextPart()
    if (!requestPart || partName(requestPart.headers) !== 'request')
      invalid('The request part must come before reference parts.')
    const input = metadata(await readRequestText(requestPart))
    const firstReference = await multipart.nextPart()
    if (firstReference && partName(firstReference.headers) !== 'reference')
      invalid('The request part must come before reference parts.')
    return {
      ...input,
      upload: createImageUpload(multipart, firstReference, cancel),
    }
  } catch (error) {
    if (error instanceof HttpError) cancel(error)
    throw error
  }
}
