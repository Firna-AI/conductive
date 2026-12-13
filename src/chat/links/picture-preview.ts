import type { PictureSize } from '../../ui/components/files/ImageView'
import { metrics } from '../../ui/design/metrics'
import { isStillPng } from './png-frames'

/**
 * The largest box of a picture in an answer, in CSS px, while the box of
 * the picture has no size, as in a closed fold: the width of the chat, and
 * the height that `AnswerPicture.module.css` allows.
 */
const largestBox: PictureSize = {
  width: Number.parseFloat(metrics.chatWidth),
  height: 240,
}

/**
 * The most device pixels for each CSS px that a preview keeps. Phones
 * draw at up to 3.
 */
const densityLimit = 3

/**
 * The formats whose picture the chat draws from a preview, each with the
 * format of its preview. A GIF or a WebP file can move, and a preview keeps
 * only its first frame. An SVG drawing stays sharp at each size. So these
 * keep their own bytes, and so does each PNG file that `isStillPng` does
 * not find to be still. A PNG preview takes WebP, which keeps transparency
 * and is smaller. A browser that cannot write WebP, such as Safari, writes
 * PNG.
 */
const previewFormats = [
  {
    source: 'data:image/png;',
    preview: 'image/webp',
    moves: (address: string) => !isStillPng(address),
  },
  { source: 'data:image/jpeg;', preview: 'image/jpeg', moves: () => false },
] as const

/**
 * The size of the preview of a picture of `size`, in pixels, for `box`, the
 * box of the picture in CSS px, on a screen of `density` device pixels for
 * each CSS px. The preview fills that box at that density, and keeps the
 * proportions. A box with no size takes `largestBox`. Null when the
 * picture is no larger than that, so its own bytes show.
 */
function previewSize(
  size: PictureSize,
  box: PictureSize,
  density: number,
): PictureSize | null {
  const room = box.width > 0 && box.height > 0 ? box : largestBox
  const pixels = Math.min(Math.max(density, 1), densityLimit)
  const scale = Math.min(
    (room.width * pixels) / size.width,
    (room.height * pixels) / size.height,
  )
  if (!(scale < 1)) return null
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  }
}

/** The bytes of `blob` as a `data:` address. */
function addressOf(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () =>
      resolve(typeof reader.result === 'string' ? reader.result : null)
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(blob)
  })
}

/**
 * Draws `image` into `canvas`, after the browser decodes it, and encodes
 * the copy as `format`. Then it empties the canvas: iOS Safari counts the
 * memory of each canvas against one limit until its collection, so an
 * empty canvas frees it at once.
 */
async function drawCopy(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  format: string,
  signal: AbortSignal,
): Promise<Blob | null> {
  try {
    await image.decode()
    if (signal.aborted) return null
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, format, 0.9),
    )
  } finally {
    canvas.width = 0
    canvas.height = 0
  }
}

/** What the preview of one picture of an answer starts from. */
export interface PreviewSource {
  /** The loaded picture, which `decodePicture` gives. */
  image: HTMLImageElement
  /** The `data:` address of its bytes. */
  address: string
  /** Its size, which the answer keeps. */
  size: PictureSize
  /** The box of the picture in the answer, in CSS px, or 0 × 0. */
  box: PictureSize
  /** The device pixels for each CSS px of the screen. */
  density: number
}

/**
 * A smaller copy of a picture of an answer, as a `data:` address. The copy
 * has the pixels of the box of the picture at the density of the screen,
 * so the picture looks the same. A phone then keeps a small copy of each
 * picture in its memory, not the whole screenshot, so a long chat with
 * many pictures takes much less memory to draw. The browser decodes the
 * picture and encodes the copy apart from the page, where it can, so the
 * chat keeps scrolling.
 *
 * Null at once when the picture shows its own bytes: a format with no
 * preview, a picture that can move, a picture no larger than its box, or a
 * browser with no canvas to draw on. The copy gives null when the browser
 * cannot draw or encode it, or after a stop through `signal`.
 */
export function picturePreview(
  source: PreviewSource,
  signal: AbortSignal,
): Promise<string | null> | null {
  const { image, address, size } = source
  const format = previewFormats.find((kind) => address.startsWith(kind.source))
  if (!format || format.moves(address)) return null
  const target = previewSize(size, source.box, source.density)
  if (!target) return null
  const canvas = document.createElement('canvas')
  canvas.width = target.width
  canvas.height = target.height
  const context = canvas.getContext('2d')
  if (!context) return null
  const copy = drawCopy(canvas, context, image, format.preview, signal)
  return copy
    .then(async (blob) => {
      if (!blob?.type.startsWith('image/') || signal.aborted) return null
      const preview = await addressOf(blob)
      return preview?.startsWith('data:image/') && !signal.aborted
        ? preview
        : null
    })
    .catch(() => null)
}
