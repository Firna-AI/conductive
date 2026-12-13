import { ascii, u32be } from '../../app/screenshots/image-bytes'

/** The length of the PNG signature, before the first chunk. */
const signatureLength = 8

/**
 * The base64 characters of the start of a picture that the check reads:
 * 64 KiB of bytes. The chunks before the pixels are small, apart from a
 * colour profile, which is a few KiB.
 */
const headLength = (64 * 1024 * 4) / 3

/** The first bytes of the base64 `data:` address of a picture. */
function headOf(address: string): Uint8Array {
  const start = address.indexOf(',') + 1
  const head = address.slice(start, start + headLength)
  const binary = atob(head.slice(0, head.length - (head.length % 4)))
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

/**
 * Whether the PNG file of the base64 `data:` address `address` holds an
 * animation: an `acTL` chunk before its first `IDAT` chunk, as the APNG
 * format places it. A file whose start the check cannot read counts as a
 * still picture, because the browser already drew it as a PNG file.
 */
export function isAnimatedPng(address: string): boolean {
  try {
    const bytes = headOf(address)
    let at = signatureLength
    while (at + 8 <= bytes.length) {
      const type = ascii(bytes, at + 4, 4)
      if (type === 'acTL') return true
      if (type === 'IDAT') return false
      at += 12 + u32be(bytes, at)
    }
    return false
  } catch {
    return false
  }
}
