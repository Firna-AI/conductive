import { Zip, ZipDeflate, ZipPassThrough, type ZipInputFile } from 'fflate'

/** The most entries that a zip without its 64-bit records can hold. */
const ZIP_MAX_ENTRIES = 65_535

/**
 * The bytes of a file that the zip reads and compresses at a time. The page
 * can run its other work between two chunks.
 */
const CHUNK_BYTES = 1_048_576

/**
 * The bytes of the compressed zip that the page keeps in its memory before
 * it moves them into a blob: 8 MiB. The browser can keep a blob out of the
 * memory of the page, so a zip of up to 1 GB never sits there whole. A zip
 * of 1 GB then has about 125 blobs.
 */
export const ZIP_FLUSH_BYTES = 8_388_608

/** The limits of one zip. */
export interface ZipLimits {
  /** The most bytes that the zip can have. */
  maxBytes: number
  /** The bytes of the zip that wait in the memory of the page for a blob. */
  flushBytes: number
}

/** A zip can store the dates from 1980 to 2099. */
function zipTime(file: Blob): number | undefined {
  if (!(file instanceof File)) return undefined
  const year = new Date(file.lastModified).getFullYear()
  return year >= 1980 && year <= 2099 ? file.lastModified : undefined
}

/** A chunk on its own `ArrayBuffer`, which a blob takes as it is. */
function onArrayBuffer(chunk: Uint8Array): chunk is Uint8Array<ArrayBuffer> {
  return chunk.buffer instanceof ArrayBuffer
}

/** The zip grew past the size limit, or holds too many entries. */
export class ZipTooLarge extends Error {}

/** The zip stopped because its signal stopped. */
export class ZipStopped extends Error {}

export function stopIf(signal: AbortSignal): void {
  if (signal.aborted) throw new ZipStopped('The zip stopped.')
}

/**
 * Writes the entries of a zip and keeps its bytes, up to the size limit.
 * Each push compresses at once, so the size is known after each chunk. The
 * compressed chunks wait in the memory of the page only until they reach
 * `flushBytes`. Then they move into one blob. A zip past its size limit or
 * its entry limit throws `ZipTooLarge`, and a stopped signal throws
 * `ZipStopped`.
 */
export class ZipWriter {
  private readonly zip: Zip
  private readonly limits: ZipLimits
  /** The compressed chunks that wait for the next blob. */
  private chunks: Uint8Array<ArrayBuffer>[] = []
  private waiting = 0
  /** The blobs of the zip so far, in their order. */
  private readonly blobs: Blob[] = []
  private size = 0
  private entries = 0
  private failure: Error | null = null

  constructor(limits: ZipLimits) {
    this.limits = limits
    this.zip = new Zip((error, chunk) => {
      if (error) {
        this.failure = error
        return
      }
      this.size += chunk.length
      this.chunks.push(onArrayBuffer(chunk) ? chunk : new Uint8Array(chunk))
      this.waiting += chunk.length
      if (this.waiting >= this.limits.flushBytes) this.flush()
    })
  }

  /** Moves the chunks that wait into one blob, out of the memory of the page. */
  private flush(): void {
    if (this.chunks.length === 0) return
    this.blobs.push(new Blob(this.chunks))
    this.chunks = []
    this.waiting = 0
  }

  /** Throws when the zip failed, or passed the size limit. */
  private check(): void {
    if (this.failure) throw this.failure
    if (this.size > this.limits.maxBytes) throw new ZipTooLarge()
  }

  private add(entry: ZipInputFile): void {
    this.entries += 1
    if (this.entries > ZIP_MAX_ENTRIES) throw new ZipTooLarge()
    this.zip.add(entry)
    this.check()
  }

  /** Adds a folder entry, so that an empty folder stays in the zip. */
  folder(path: string): void {
    const entry = new ZipPassThrough(`${path}/`)
    this.add(entry)
    entry.push(new Uint8Array(0), true)
    this.check()
  }

  /**
   * Adds a file. A `File` keeps its date when the zip can store it, and
   * other data takes the date of the zip.
   */
  async file(path: string, file: Blob, signal: AbortSignal): Promise<void> {
    const entry = new ZipDeflate(path, { level: 6 })
    entry.mtime = zipTime(file)
    this.add(entry)
    for (let start = 0; start < file.size; start += CHUNK_BYTES) {
      stopIf(signal)
      const chunk = file.slice(start, start + CHUNK_BYTES)
      entry.push(new Uint8Array(await chunk.arrayBuffer()))
      this.check()
    }
    entry.push(new Uint8Array(0), true)
    this.check()
  }

  /** Ends the zip and gives its bytes as blobs, in their order. */
  end(): Blob[] {
    this.zip.end()
    this.check()
    this.flush()
    return this.blobs
  }

  stop(): void {
    this.zip.terminate()
  }
}
