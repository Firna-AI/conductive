import { useEffect, useState, type RefObject } from 'react'
import type { PictureSize } from '../../ui/components/files/ImageView'
import { decodePicture, drawingSize } from '../../files/page/decode-picture'
import { isDrawing } from '../../files/page/file-view'
import type {
  ChatPictures,
  PictureRead,
  StoredPictures,
} from '../../files/page/picture-reads'
import { picturePreview } from './picture-preview'

/**
 * What the read of a picture gave: its address with the size that the
 * browser drew, the address that the answer shows, whether it is the
 * stored picture, and whether it is a drawing, such as an SVG file, or a
 * failure. A failed read, a file over the read limit, and bytes that the
 * browser cannot draw all fail.
 */
export type PictureOutcome =
  | {
      kind: 'drawn'
      /**
       * The bytes of the whole picture, which the window of a stored
       * picture opens. `picturePress` says what a press opens.
       */
      address: string
      /**
       * The address that the answer draws: the preview of the picture at
       * the size of its box, as `picturePreview` makes it, else `address`.
       */
      shown: string
      size: PictureSize
      stored: boolean
      drawing: boolean
    }
  | { kind: 'failed' }

/** Where the picture of one image of an agent message can come from. */
export interface PictureSources {
  /**
   * The stored picture of the image, by its agent message and its address
   * as the agent wrote it, with the reads of the chat. Null when the chat
   * reads no stored picture.
   */
  stored: { reads: StoredPictures; address: string } | null
  /** The live reads of the chat, while the cloud computer runs. */
  live: ChatPictures | undefined
}

/** An outcome, with the picture that it belongs to. */
interface Kept {
  id: string
  outcome: PictureOutcome
}

const failed: PictureRead = { status: 'failed' }

/**
 * The address of the picture, whether it is stored, and whether it is a
 * drawing, or null.
 */
type Found = { address: string; stored: boolean; drawing: boolean } | null

/**
 * Reads the stored picture first. Only when the app keeps none, the live
 * file, with the live reads, as "Pictures in answers" of
 * `file-mentions-answers.md` says. A failed stored read shows no picture.
 * `message` is the ID of the item of the agent message in the transcript,
 * its turn and its message ID, which names its stored pictures too. The
 * reply of a stored picture says whether it is a drawing. A live file is
 * one by the extension of its path, as its file tab reads it.
 */
async function findPicture(
  sources: PictureSources,
  path: string,
  message: string,
  signal: AbortSignal,
): Promise<Found> {
  const { stored, live } = sources
  if (stored) {
    const key = {
      kind: 'answer',
      messageId: message,
      address: stored.address,
    } as const
    const read = await stored.reads.readStored(key, signal)
    if (read.status === 'picture')
      return { address: read.address, stored: true, drawing: read.drawing }
    if (read.status === 'failed') return null
  }
  if (!live) return null
  const read = await live.read(path, signal, message).catch(() => failed)
  return read.status === 'picture'
    ? { address: read.address, stored: false, drawing: isDrawing(path) }
    : null
}

/**
 * The outcome of the picture at `path` in the agent message whose item has
 * the ID `message`, or null while it is not known. That ID also names the
 * stored picture of the image, with its address. The read starts once
 * `start` is true. It reads the stored picture first, and the live file
 * only when the app keeps no stored picture and the chat gives live reads.
 * The browser then decodes the bytes to learn their size. A drawing, such
 * as an SVG file, with no size takes `drawingSize`. A picture larger than
 * its box then shows from a preview at the size of that box, which `box`
 * holds when the decode ends, so the chat keeps no whole screenshot drawn.
 * The outcome comes once the preview is ready. The reads keep the result
 * of each picture, so a newer answer reads a reused file name again.
 * An unmount, or a change of a reader, the picture, or the message, aborts
 * the read and stops the decode, so no older outcome shows. A change of the
 * live reads, as when the cloud computer stops, reads again, and a kept
 * stored picture then shows at once.
 */
export function usePictureRead(
  sources: PictureSources,
  path: string,
  message: string,
  start: boolean,
  box: RefObject<Element | null>,
): PictureOutcome | null {
  const [kept, setKept] = useState<Kept | null>(null)
  const { live } = sources
  const reads = sources.stored?.reads
  const address = sources.stored?.address
  const id = [path, message, address ?? ''].join('\0')
  useEffect(() => {
    const stored = reads && address !== undefined ? { reads, address } : null
    if ((!stored && !live) || !start) return
    const controller = new AbortController()
    let stopDecode: (() => void) | undefined
    const keep = (outcome: PictureOutcome) => setKept({ id, outcome })
    const settle = (found: Found) => {
      if (controller.signal.aborted) return
      if (!found) {
        keep({ kind: 'failed' })
        return
      }
      stopDecode = decodePicture(
        found.address,
        (decoded, image) => {
          if (decoded.status === 'failed') return keep({ kind: 'failed' })
          const { size } = decoded
          const shows = (shown: string | null) => {
            if (controller.signal.aborted) return
            const outcome = { ...found, size, shown: shown ?? found.address }
            keep({ kind: 'drawn', ...outcome })
          }
          const place = box.current?.getBoundingClientRect()
          const source = {
            image,
            address: found.address,
            size,
            box: { width: place?.width ?? 0, height: place?.height ?? 0 },
            density: window.devicePixelRatio,
          }
          const preview = picturePreview(source, controller.signal)
          if (preview) void preview.then(shows)
          else shows(null)
        },
        found.drawing ? drawingSize : undefined,
      )
    }
    findPicture({ stored, live }, path, message, controller.signal).then(
      settle,
      () => settle(null),
    )
    return () => {
      controller.abort()
      stopDecode?.()
    }
  }, [reads, address, live, path, message, start, id, box])
  return kept?.id === id ? kept.outcome : null
}
