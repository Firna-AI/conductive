import { useEffect, useState } from 'react'
import type { PictureSize } from '../../ui/components/files/ImageView'
import { decodePicture, drawingSize } from '../../files/page/decode-picture'
import { isDrawing } from '../../files/page/file-view'
import type {
  ChatPictures,
  PictureRead,
  StoredPictures,
} from '../../files/page/picture-reads'

/**
 * What the read of a picture gave: its address with the size that the
 * browser drew, and whether it is the stored picture, or a failure. A
 * failed read, a file over the read limit, and bytes that the browser
 * cannot draw all fail.
 */
export type PictureOutcome =
  | { kind: 'drawn'; address: string; size: PictureSize; stored: boolean }
  | { kind: 'failed' }

/** Where the picture of one image of an agent message can come from. */
export interface PictureSources {
  /**
   * The stored picture of the image, by the ID of its agent message and its
   * address as the agent wrote it, with the reads of the chat. Null when
   * the chat reads no stored picture.
   */
  stored: { reads: StoredPictures; messageId: string; address: string } | null
  /** The live reads of the chat, while the cloud computer runs. */
  live: ChatPictures | undefined
}

/** An outcome, with the picture that it belongs to. */
interface Kept {
  id: string
  outcome: PictureOutcome
}

const failed: PictureRead = { status: 'failed' }

/** The address of the picture and whether it is stored, or null. */
type Found = { address: string; stored: boolean } | null

/**
 * Reads the stored picture first. Only when the app keeps none, the live
 * file, with the live reads, as "Pictures in answers" of
 * `file-mentions-answers.md` says. A failed stored read shows no picture.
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
      messageId: stored.messageId,
      address: stored.address,
    } as const
    const read = await stored.reads.readStored(key, path, signal)
    if (read.status === 'picture')
      return { address: read.address, stored: true }
    if (read.status === 'failed') return null
  }
  if (!live) return null
  const read = await live.read(path, signal, message).catch(() => failed)
  return read.status === 'picture'
    ? { address: read.address, stored: false }
    : null
}

/**
 * The outcome of the picture at `path` in the agent message whose item has
 * the ID `message`, or null while it is not known. The read starts once
 * `start` is true. It reads the stored picture first, and the live file
 * only when the app keeps no stored picture and the chat gives live reads.
 * The browser then decodes the bytes to learn their size. An SVG drawing
 * with no size takes `drawingSize`. The reads keep the result of each
 * picture, so a newer answer reads a reused file name again. An unmount, or
 * a change of a reader, the picture, or the message, aborts the read and
 * stops the decode, so no older outcome shows. A change of the live reads,
 * as when the cloud computer stops, reads again, and a kept stored picture
 * then shows at once.
 */
export function usePictureRead(
  sources: PictureSources,
  path: string,
  message: string,
  start: boolean,
): PictureOutcome | null {
  const [kept, setKept] = useState<Kept | null>(null)
  const { live } = sources
  const reads = sources.stored?.reads
  const messageId = sources.stored?.messageId
  const address = sources.stored?.address
  const id = [path, message, messageId ?? '', address ?? ''].join('\0')
  useEffect(() => {
    const stored =
      reads && messageId !== undefined && address !== undefined
        ? { reads, messageId, address }
        : null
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
        (decoded) =>
          keep(
            decoded.status === 'drawn'
              ? { kind: 'drawn', ...found, size: decoded.size }
              : { kind: 'failed' },
          ),
        isDrawing(path) ? drawingSize : undefined,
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
  }, [reads, messageId, address, live, path, message, start, id])
  return kept?.id === id ? kept.outcome : null
}
