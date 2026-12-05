const signature = '\x89PNG\r\n\x1a\n'

/** Decode only the groups of four characters that cover this byte range. */
function bytesAt(data: string, offset: number, length: number): string {
  const skip = offset % 3
  const start = ((offset - skip) / 3) * 4
  const end = start + Math.ceil((skip + length) / 3) * 4
  return atob(data.slice(start, end)).slice(skip, skip + length)
}

/** Check PNG chunk boundaries without copying or inflating the image. */
export function completePngBase64(data: unknown): data is string {
  if (
    typeof data !== 'string' ||
    data.length < 12 ||
    data.length % 4 !== 0 ||
    data.endsWith('===') ||
    /[^A-Za-z0-9+/=]|=[^=]/.test(data)
  )
    return false
  const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0
  const size = (data.length / 4) * 3 - padding
  if (bytesAt(data, 0, signature.length) !== signature) return false

  let imageData = false
  let offset = signature.length
  while (offset + 12 <= size) {
    const header = bytesAt(data, offset, 8)
    const length =
      header.charCodeAt(0) * 0x1000000 +
      header.charCodeAt(1) * 0x10000 +
      header.charCodeAt(2) * 0x100 +
      header.charCodeAt(3)
    const type = header.slice(4)
    const first = offset === signature.length
    offset += 12 + length
    if (offset > size) return false
    if (first ? type !== 'IHDR' || length !== 13 : type === 'IHDR') return false
    if (type === 'IDAT') imageData = true
    if (type === 'IEND') return imageData && length === 0 && offset === size
  }
  return false
}
