import type { PictureSize } from '../../ui/components/files/ImageView'
import { metrics } from '../../ui/design/metrics'

/**
 * The largest box of a picture in an answer, in CSS px: the width of the
 * chat, and the height that `AnswerPicture.module.css` allows.
 */
const shownLimit = { width: Number.parseFloat(metrics.chatWidth), height: 240 }

/**
 * The most device pixels for each CSS px that a preview keeps. Phones
 * draw at up to 3.
 */
const densityLimit = 3

/**
 * The formats whose picture the chat draws from a preview, each with the
 * format of its preview. A GIF file can move, and a preview keeps only its
 * first frame. An SVG drawing stays sharp at each size. So both keep their
 * own bytes. A PNG preview takes WebP, which keeps transparency and is
 * smaller. A browser that cannot write WebP, such as Safari, writes PNG.
 */
const previewFormats = [
  { source: 'data:image/png;', preview: 'image/webp' },
  { source: 'data:image/jpeg;', preview: 'image/jpeg' },
] as const

/**
 * The size of the preview of a picture of `size`, in pixels, for a screen
 * of `density` device pixels for each CSS px. The preview fills the largest
 * box of the picture at that density, and keeps the proportions. Null when
 * the picture is no larger than that, so its own bytes show.
 */
function previewSize(size: PictureSize, density: number): PictureSize | null {
  const pixels = Math.min(Math.max(density, 1), densityLimit)
  const scale = Math.min(
    (shownLimit.width * pixels) / size.width,
    (shownLimit.height * pixels) / size.height,
  )
  if (!(scale < 1)) return null
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  }
}

/**
 * A smaller copy of the loaded picture `image` at `address`, as a `data:`
 * address, for a picture of an answer. Its `size` is the size of the
 * picture, which the answer keeps. The box of the picture in an answer is
 * never larger than 240 CSS px high and the width of the chat, so the
 * copy has the pixels of that box at the density of the screen, and the
 * picture looks the same. A phone then keeps a small copy of each picture
 * in its memory, not the whole screenshot, so a long chat with many
 * pictures takes much less memory to draw.
 * Null when the picture shows its own bytes: a format with no preview, a
 * picture no larger than its box, or a browser that cannot draw the copy.
 */
export function picturePreview(
  image: CanvasImageSource,
  address: string,
  size: PictureSize,
  density: number,
): string | null {
  const format = previewFormats.find(({ source }) => address.startsWith(source))
  const target = format ? previewSize(size, density) : null
  if (!format || !target) return null
  try {
    const canvas = document.createElement('canvas')
    canvas.width = target.width
    canvas.height = target.height
    const context = canvas.getContext('2d')
    if (!context) return null
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, target.width, target.height)
    const preview = canvas.toDataURL(format.preview, 0.9)
    // A canvas that the browser cannot draw gives `data:,`.
    return preview.startsWith('data:image/') ? preview : null
  } catch {
    return null
  }
}
