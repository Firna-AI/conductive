import { imageError } from './image-errors'

export interface MultipartPart {
  headers: Record<string, string>
  body(): AsyncGenerator<Uint8Array>
}

const CRLF = new Uint8Array([13, 10])
const ENCODER = new TextEncoder()
const DECODER = new TextDecoder()

export class MultipartReader {
  private buffer: Uint8Array<ArrayBufferLike> = new Uint8Array(0)
  private ended = false
  private final = false

  private readonly reader: ReadableStreamDefaultReader<Uint8Array>
  private readonly boundary: Uint8Array

  constructor(
    reader: ReadableStreamDefaultReader<Uint8Array>,
    boundary: Uint8Array,
  ) {
    this.reader = reader
    this.boundary = boundary
  }

  async start(): Promise<void> {
    const line = await this.line()
    const expected = `--${DECODER.decode(this.boundary)}`
    if (DECODER.decode(line) !== expected)
      invalid('Send valid multipart boundaries.')
  }

  async nextPart(): Promise<MultipartPart | null> {
    if (this.final) return null
    const values: Record<string, string> = {}
    for (;;) {
      const line = DECODER.decode(await this.line())
      if (line === '') break
      const separator = line.indexOf(':')
      if (separator <= 0) invalid('Send valid multipart headers.')
      values[line.slice(0, separator).trim().toLowerCase()] = line
        .slice(separator + 1)
        .trim()
    }
    return { headers: values, body: () => this.body() }
  }

  private async *body(): AsyncGenerator<Uint8Array> {
    const marker = concat(ENCODER.encode('\r\n--'), this.boundary)
    for (;;) {
      const index = find(this.buffer, marker)
      if (index >= 0) {
        if (index > 0) yield this.take(index)
        this.take(marker.byteLength)
        const suffix = await this.takeExact(2)
        if (equalBytes(suffix, ENCODER.encode('--'))) {
          this.final = true
          this.ended = true
          return
        }
        if (equalBytes(suffix, CRLF)) return
        invalid('Send valid multipart boundaries.')
      }
      if (this.ended) invalid('The multipart body ended before its boundary.')
      const safe = safePrefix(this.buffer, marker)
      if (safe > 0) yield this.take(safe)
      else await this.fill()
    }
  }

  private async line(): Promise<Uint8Array> {
    for (;;) {
      const index = find(this.buffer, CRLF)
      if (index >= 0) {
        if (index > 8192) invalid('Multipart headers are too large.')
        const line = this.take(index)
        this.take(CRLF.byteLength)
        return line
      }
      if (this.buffer.byteLength > 8192)
        invalid('Multipart headers are too large.')
      await this.fill()
    }
  }

  private async fill(): Promise<void> {
    if (this.ended) invalid('The multipart body ended unexpectedly.')
    const result = await this.reader.read()
    if (result.done) {
      this.ended = true
      return
    }
    this.buffer =
      this.buffer.byteLength === 0
        ? result.value
        : concat(this.buffer, result.value)
  }

  private async takeExact(size: number): Promise<Uint8Array> {
    while (this.buffer.byteLength < size) await this.fill()
    return this.take(size)
  }

  private take(size: number): Uint8Array<ArrayBufferLike> {
    const value = this.buffer.subarray(0, size)
    this.buffer = this.buffer.subarray(size)
    return value
  }
}

function invalid(message: string): never {
  throw imageError('invalid_input', message)
}

export function partName(headers: Record<string, string>): string {
  return (
    headers['content-disposition']?.match(/(?:^|;)\s*name="([^"]+)"/)?.[1] ?? ''
  )
}

function equalBytes(left: Uint8Array, right: Uint8Array): boolean {
  return (
    left.byteLength === right.byteLength &&
    left.every((value, index) => value === right[index])
  )
}

function concat(
  left: Uint8Array<ArrayBufferLike>,
  right: Uint8Array<ArrayBufferLike>,
): Uint8Array<ArrayBuffer> {
  const result = new Uint8Array(left.byteLength + right.byteLength)
  result.set(left)
  result.set(right, left.byteLength)
  return result
}

function find(value: Uint8Array, needle: Uint8Array): number {
  outer: for (
    let index = 0;
    index <= value.byteLength - needle.byteLength;
    index++
  ) {
    for (let offset = 0; offset < needle.byteLength; offset++)
      if (value[index + offset] !== needle[offset]) continue outer
    return index
  }
  return -1
}

function safePrefix(value: Uint8Array, marker: Uint8Array): number {
  const maximum = Math.min(value.byteLength, marker.byteLength - 1)
  for (let length = maximum; length > 0; length--) {
    const start = value.byteLength - length
    let matches = true
    for (let offset = 0; offset < length; offset++) {
      if (value[start + offset] !== marker[offset]) {
        matches = false
        break
      }
    }
    if (matches) return start
  }
  return value.byteLength
}
