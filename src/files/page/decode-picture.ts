import type { PictureSize } from '../../ui/components/files/ImageView'

/**
 * The size of an SVG drawing for which the browser gives no size: the
 * default size of a replaced element in CSS.
 */
export const drawingSize: PictureSize = { width: 300, height: 150 }

/** The outcome of one decode: the size of the picture, or a failure. */
export type DecodedPicture =
  { status: 'drawn'; size: PictureSize } | { status: 'failed' }

/**
 * Loads the picture of one address in the browser, apart from the page,
 * to learn its size before the page draws it. `done` runs once: with the
 * size and the loaded image, or with a failure when the browser cannot
 * draw the bytes or finds no size in them. With `fallback`, a picture with
 * no size shows at that size instead, as an SVG drawing with no width and
 * no `viewBox` does. The returned function stops the wait, and then `done`
 * never runs, so the outcome of an older address never shows.
 *
 * Once `done` runs or the wait stops, the decode keeps no reference to the
 * image, also through the returned function. So a caller that keeps none
 * either lets the browser free the whole picture.
 */
export function decodePicture(
  address: string,
  done: (decoded: DecodedPicture, image: HTMLImageElement) => void,
  fallback?: PictureSize,
): () => void {
  let image: HTMLImageElement | null = new Image()
  const stop = () => {
    if (!image) return
    image.onload = null
    image.onerror = null
    image = null
  }
  const finish = (decoded: DecodedPicture) => {
    const loaded = image
    stop()
    if (loaded) done(decoded, loaded)
  }
  image.onload = () => {
    if (!image) return
    const { naturalWidth: width, naturalHeight: height } = image
    if (width > 0 && height > 0) {
      finish({ status: 'drawn', size: { width, height } })
    } else {
      finish(
        fallback ? { status: 'drawn', size: fallback } : { status: 'failed' },
      )
    }
  }
  image.onerror = () => finish({ status: 'failed' })
  image.src = address
  return stop
}
