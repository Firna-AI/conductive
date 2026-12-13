import { ascii, u32be } from '../../app/screenshots/image-bytes'

/** The length of the PNG signature, before the first chunk. */
const signatureLength = 8

/** The length of the head of a chunk: its length and its type. */
const chunkHead = 8

/**
 * The most chunks that the check reads before the pixels. A real file has
 * a few. A file with more keeps its bytes.
 */
const chunkLimit = 10_000

/**
 * The `length` bytes at byte `at` of the base64 text `base64`, or null past
 * its end. It decodes only the base64 groups that hold them.
 */
function bytesAt(
  base64: string,
  at: number,
  length: number,
): Uint8Array | null {
  const first = Math.floor(at / 3) * 4
  const last = Math.ceil((at + length) / 3) * 4
  if (last > base64.length) return null
  const binary = atob(base64.slice(first, last))
  const skip = at % 3
  if (binary.length < skip + length) return null
  const part = binary.slice(skip, skip + length)
  return Uint8Array.from(part, (char) => char.charCodeAt(0))
}

/**
 * Whether the PNG file of the base64 `data:` address `address` is sure to
 * be a still picture: the check reads the head of each chunk in turn, and
 * reaches the first `IDAT` chunk, the pixels, with no `acTL` chunk, which
 * the APNG format places before the pixels for an animation. It reads only
 * the heads, so a large chunk of text before the pixels costs nothing. A
 * file that it cannot read to the pixels counts as one that can move, so
 * it keeps its bytes.
 */
export function isStillPng(address: string): boolean {
  try {
    const base64 = address.slice(address.indexOf(',') + 1)
    let at = signatureLength
    for (let chunk = 0; chunk < chunkLimit; chunk += 1) {
      const head = bytesAt(base64, at, chunkHead)
      if (!head) return false
      const type = ascii(head, 4, 4)
      if (type === 'acTL') return false
      if (type === 'IDAT') return true
      at += chunkHead + u32be(head, 0) + 4
    }
    return false
  } catch {
    return false
  }
}
