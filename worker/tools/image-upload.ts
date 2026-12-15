import { readImage } from '../../src/shared/images'
import { HttpError } from '../http'
import { imageError } from './image-errors'
import {
  MultipartReader,
  partName,
  type MultipartPart,
} from './image-multipart'

const REFERENCE_COUNT = 4
const REFERENCE_BYTES = 20 * 1024 * 1024
const SIGNATURE_BYTES = 12

export interface ImageUpload {
  readonly hasReferences: boolean
  readonly failure: ReturnType<typeof imageError> | undefined
  abort(reason: unknown): void
  references(): AsyncGenerator<{
    kind: 'png' | 'jpeg' | 'webp'
    body: AsyncIterable<Uint8Array>
  }>
}

export function createImageUpload(
  multipart: MultipartReader,
  first: MultipartPart | null,
  cancel: (reason: unknown) => void,
): ImageUpload {
  return new StreamingImageUpload(multipart, first, cancel)
}

class StreamingImageUpload implements ImageUpload {
  private pending: MultipartPart | null
  private referenceCount = 0
  private totalBytes = 0
  failure: ReturnType<typeof imageError> | undefined
  private readonly multipart: MultipartReader
  private readonly cancel: (reason: unknown) => void

  constructor(
    multipart: MultipartReader,
    first: MultipartPart | null,
    cancel: (reason: unknown) => void,
  ) {
    this.multipart = multipart
    this.cancel = cancel
    this.pending = first
  }

  abort(reason: unknown): void {
    this.cancel(reason)
  }

  get hasReferences(): boolean {
    return this.pending !== null
  }

  async *references(): AsyncGenerator<{
    kind: 'png' | 'jpeg' | 'webp'
    body: AsyncIterable<Uint8Array>
  }> {
    try {
      while (this.pending) {
        if (++this.referenceCount > REFERENCE_COUNT)
          this.invalid('Use up to four reference images.')
        if (partName(this.pending.headers) !== 'reference')
          this.invalid('Send only reference parts after the request part.')
        const part = this.pending
        const checked = await this.checkedPart(part.body())
        yield checked
        this.pending = await this.multipart.nextPart()
      }
      if (this.totalBytes > REFERENCE_BYTES)
        this.invalid('Use up to 20 MiB of reference images in total.')
    } catch (error) {
      if (error instanceof HttpError) this.failure = error
      throw error
    }
  }

  private async checkedPart(body: AsyncGenerator<Uint8Array>): Promise<{
    kind: 'png' | 'jpeg' | 'webp'
    body: AsyncIterable<Uint8Array>
  }> {
    const prefix: Uint8Array[] = []
    let prefixBytes = 0
    let kind: 'png' | 'jpeg' | 'webp' | undefined
    while (!kind) {
      const next = await body.next()
      if (next.done) this.invalid('Use PNG, JPEG, or WebP reference images.')
      prefix.push(next.value)
      prefixBytes += next.value.byteLength
      const bytes = new Uint8Array(Math.min(prefixBytes, SIGNATURE_BYTES))
      let offset = 0
      for (const part of prefix) {
        const slice = part.subarray(0, Math.max(0, bytes.byteLength - offset))
        bytes.set(slice, offset)
        offset += slice.byteLength
      }
      const detected = readImage(bytes)?.kind
      if (detected === 'gif')
        this.invalid('Use PNG, JPEG, or WebP reference images.')
      if (detected === 'png' || detected === 'jpeg' || detected === 'webp')
        kind = detected
      // Twelve bytes hold every accepted signature, so a part that still
      // matches none is not an image. Refuse it before reading more.
      else if (bytes.byteLength >= SIGNATURE_BYTES)
        this.invalid('Use PNG, JPEG, or WebP reference images.')
    }
    return { kind, body: this.validatedBody(prefix, body) }
  }

  private async *validatedBody(
    prefix: readonly Uint8Array[],
    body: AsyncGenerator<Uint8Array>,
  ): AsyncGenerator<Uint8Array> {
    for (const chunk of prefix) yield* this.counted(chunk)
    for await (const chunk of body) yield* this.counted(chunk)
  }

  private *counted(chunk: Uint8Array): Generator<Uint8Array> {
    this.totalBytes += chunk.byteLength
    if (this.totalBytes > REFERENCE_BYTES)
      this.invalid('Use up to 20 MiB of reference images in total.')
    yield chunk
  }

  private invalid(message: string): never {
    throw imageError('invalid_input', message)
  }
}
