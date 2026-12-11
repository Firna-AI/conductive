import type { FileResponse } from '../../shared/generated/FileResponse'
import { fileText, type FileText } from '../model/file-text'

/**
 * What a file page shows of a read: a picture, text, or the mark of a
 * file that is not text. A picture holds a `data:` address of the bytes
 * of the read, because the content security policy of the apps lets an
 * image load from `data:`, but not from `blob:`. The page draws it in an
 * `<img>` element, so the browser runs no script of an SVG file and loads
 * no other file for it.
 */
export type FileView = FileText | { kind: 'picture'; address: string }

/**
 * A picture format: its media type, and whether its file is a drawing, a
 * text with lines that its tab also shows under Source. The browser draws
 * an SVG file in an `<img>` element only with its own media type.
 */
export interface PictureFormat {
  type: string
  drawing: boolean
}

/** Each picture format, by the extension of a file name in lower case. */
const pictureFormats: ReadonlyMap<string, PictureFormat> = new Map([
  ['png', { type: 'image/png', drawing: false }],
  ['jpg', { type: 'image/jpeg', drawing: false }],
  ['jpeg', { type: 'image/jpeg', drawing: false }],
  ['gif', { type: 'image/gif', drawing: false }],
  ['webp', { type: 'image/webp', drawing: false }],
  ['svg', { type: 'image/svg+xml', drawing: true }],
])

function formatOf(path: string): PictureFormat | undefined {
  const extension = /\.([^./]+)$/.exec(path)?.[1]
  return extension ? pictureFormats.get(extension.toLowerCase()) : undefined
}

/**
 * The media type of a file that a file page shows as a picture, by the
 * extension of its path, or undefined for each other file.
 */
export function pictureType(path: string): string | undefined {
  return formatOf(path)?.type
}

/**
 * A drawing: a picture file that is text, such as an SVG file. Its tab
 * switches between the picture and its source, and it stays smooth at each
 * zoom.
 */
export function isDrawing(path: string): boolean {
  return formatOf(path)?.drawing === true
}

/**
 * The picture format of a media type, such as the type that the reply of a
 * stored chat picture names, or undefined for a type of no format above.
 */
export function pictureFormatOfType(
  mediaType: string,
): PictureFormat | undefined {
  for (const format of pictureFormats.values())
    if (format.type === mediaType) return format
  return undefined
}

/**
 * Whether the tab of a file can show its lines: each file, except a picture
 * that is not text, such as a PNG file.
 */
export function showsLines(path: string): boolean {
  return formatOf(path)?.drawing !== false
}

/** The bytes as base64, in steps that keep each `fromCharCode` call short. */
function base64Of(bytes: Uint8Array): string {
  const step = 0x8000
  let binary = ''
  for (let at = 0; at < bytes.length; at += step) {
    binary += String.fromCharCode(...bytes.subarray(at, at + step))
  }
  return btoa(binary)
}

/**
 * The view of the read of `path`, the real path. A PNG, JPEG, GIF, WebP,
 * or SVG file is a picture by the extension of its name, whatever media type
 * the read gives, because the reads do not give the right type of each
 * image. Its address holds the bytes of the read, also when the read sent
 * them as text. An empty file stays empty, as it has no bytes to draw.
 * Each other file is its text, or a file that is not text.
 */
export function fileView(path: string, file: FileResponse): FileView {
  const type = pictureType(path)
  if (!type || file.content === '') return fileText(file)
  const content =
    file.encoding === 'base64'
      ? file.content
      : base64Of(new TextEncoder().encode(file.content))
  return { kind: 'picture', address: `data:${type};base64,${content}` }
}
