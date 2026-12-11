import { useCallback, useEffect, useRef, useState } from 'react'
import { decodePicture, drawingSize } from '../../files/page/decode-picture'
import { isDrawing } from '../../files/page/file-view'
import { useStoredPictures } from './stored-pictures'

/** What the chip of an attached image does with its stored picture. */
export interface StoredChip {
  /** Reads the stored picture of the file, and shows it once it decodes. */
  open: () => void
  /** A press found no stored picture, or bytes that the browser cannot draw. */
  missing: boolean
}

/**
 * The stored picture of an attached file, which a press on its chip opens
 * with no resume, as "Chips of attached files" of `file-mentions.md` says.
 * The read starts at the press, through the reads of the chat, so the sent
 * message shows no picture. A picture that decodes shows in the window of
 * an expanded picture, or on its page on a phone. When the app keeps no
 * stored picture of the file, or the browser cannot draw it, `missing`
 * holds from then on, and `fallback` runs, such as the open of the file
 * tab. A failed read shows nothing, and the next press reads again. A press
 * while a read runs does nothing. An unmount aborts the read.
 */
export function useStoredChip(
  file: { id: string; name: string },
  fallback: (() => void) | null,
): StoredChip {
  const stored = useStoredPictures()
  const [missing, setMissing] = useState(false)
  const running = useRef<(() => void) | null>(null)
  useEffect(() => () => running.current?.(), [])
  const { id, name } = file
  const open = useCallback(() => {
    if (!stored || running.current) return
    const controller = new AbortController()
    let stopDecode: (() => void) | undefined
    const stop = () => {
      controller.abort()
      stopDecode?.()
    }
    running.current = stop
    const end = () => {
      if (running.current === stop) running.current = null
    }
    const lost = () => {
      end()
      setMissing(true)
      fallback?.()
    }
    const key = { kind: 'attachment', fileId: id } as const
    void stored.reads.readStored(key, name, controller.signal).then((read) => {
      if (controller.signal.aborted || read.status === 'failed') return end()
      if (read.status === 'missing') return lost()
      const { address } = read
      const smooth = isDrawing(name)
      stopDecode = decodePicture(
        address,
        (decoded) => {
          if (decoded.status === 'failed') return lost()
          end()
          stored.show({ address, name, size: decoded.size, smooth })
        },
        smooth ? drawingSize : undefined,
      )
    })
  }, [stored, id, name, fallback])
  return { open, missing }
}
