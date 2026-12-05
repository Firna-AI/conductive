import type { GenerateImageRequest } from '../../src/shared/generated/GenerateImageRequest'
import { readImage } from '../../src/shared/images'
import { isRecord } from '../http'
import { imageError } from './image-errors'

const PROMPT_CHARACTERS = 32_000
const REFERENCE_COUNT = 4
const REFERENCE_BYTES = 20 * 1024 * 1024

interface ImageReference {
  file: Blob
  kind: 'png' | 'jpeg' | 'webp'
}

export type ImageInput = Required<GenerateImageRequest> & {
  references: readonly ImageReference[]
}

function readMetadata(text: string): Required<GenerateImageRequest> {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw imageError('invalid_input', 'Send valid image request fields.')
  }
  if (!isRecord(value))
    throw imageError('invalid_input', 'Send valid image request fields.')
  const { prompt } = value
  if (
    typeof prompt !== 'string' ||
    prompt.length === 0 ||
    prompt.length > 2 * PROMPT_CHARACTERS ||
    (prompt.length > PROMPT_CHARACTERS &&
      Array.from(prompt).length > PROMPT_CHARACTERS)
  )
    throw imageError('invalid_input', 'Use a prompt of 1 to 32,000 characters.')
  const size = value.size === undefined ? 'auto' : value.size
  if (typeof size !== 'string' || !/^(auto|[1-9]\d*x[1-9]\d*)$/.test(size))
    throw imageError('invalid_input', 'Use auto or a size such as 1024x1024.')
  const quality = value.quality === undefined ? 'auto' : value.quality
  if (
    quality !== 'auto' &&
    quality !== 'low' &&
    quality !== 'medium' &&
    quality !== 'high'
  )
    throw imageError('invalid_input', 'Use auto, low, medium, or high quality.')
  return { prompt, size, quality }
}

async function imageReference(file: File): Promise<ImageReference> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const kind = readImage(bytes)?.kind
  if (!kind || kind === 'gif')
    throw imageError(
      'invalid_input',
      'Use PNG, JPEG, or WebP reference images.',
    )
  const type = `image/${kind}`
  return {
    kind,
    file: file.type === type ? file : file.slice(0, file.size, type),
  }
}

function multipartError(): never {
  throw imageError(
    'invalid_input',
    'Send one request part and any reference files as multipart form data.',
  )
}

export async function readImageInput(request: Request): Promise<ImageInput> {
  const mediaType = request.headers
    .get('Content-Type')
    ?.split(';')[0]
    .trim()
    .toLowerCase()
  if (mediaType !== 'multipart/form-data') return multipartError()
  const parts = await request.formData().catch(multipartError)
  const metadata = parts.getAll('request')
  if (metadata.length !== 1) return multipartError()
  const part = metadata[0]
  const input = readMetadata(
    typeof part === 'string' ? part : await part.text(),
  )
  const references = parts.getAll('reference')
  if (references.length > REFERENCE_COUNT)
    throw imageError('invalid_input', 'Use up to four reference images.')
  const files = references.map((file) => {
    if (typeof file === 'string') return multipartError()
    return file
  })
  if (files.reduce((total, file) => total + file.size, 0) > REFERENCE_BYTES)
    throw imageError(
      'invalid_input',
      'Use up to 20 MiB of reference images in total.',
    )
  return { ...input, references: await Promise.all(files.map(imageReference)) }
}
