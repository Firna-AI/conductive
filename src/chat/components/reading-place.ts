import {
  createContext,
  useLayoutEffect,
  useMemo,
  useRef,
  type RefObject,
} from 'react'
import type { PlaceMemory } from './chat-place'
import { ReadingPlace, type RowKeeper } from './place-keeper'

/** The keeper of the chat, as `ChatPane` holds it. */
export interface PlaceKeeper extends RowKeeper {
  /** Shows the bottom of the chat, such as for the button to the bottom. */
  bottom(): void
}

/** The keeper of the chat, which `ChatPane` gives. Outside a chat, nothing moves. */
export const ChatKeeper = createContext<RowKeeper>({
  keep: () => {},
  settle: () => {},
})

/**
 * The keeper of the reader's place in a chat. It notes the read place at
 * each scroll of `scroller`. It settles in the task of each change of the
 * page in `transcript` that a `MutationObserver` sees, so a scroll of the
 * reader in the same frame stays. It also settles after each change of size
 * that a `ResizeObserver` sees in `transcript` or in `scroller`. `shown` says
 * whether the chat shows its transcript. `sent` holds the IDs of the
 * messages that the user sent from this chat and that wait for their reply.
 * Each new ID shows the bottom of the chat, also while the reader is
 * scrolled up. A message of another member comes as an event, not as a
 * sent ID, so it moves no reader.
 *
 * `memory` keeps the place of the shown session while another tab shows. A
 * new `memory`, for another session, shows the place that it kept. The IDs
 * in `sent` that the session already had then move nothing.
 *
 * `answer` is the ID of the newest answer whose top the chat shows, or null.
 * Each new ID shows the top of its message while the chat is at the bottom,
 * also the first one after the transcript shows.
 */
export function useReadingPlace(
  scroller: RefObject<HTMLElement | null>,
  transcript: RefObject<HTMLElement | null>,
  shown: boolean,
  sent: readonly string[],
  memory: PlaceMemory | null = null,
  answer: string | null = null,
): PlaceKeeper {
  const place = useRef<ReadingPlace | null>(null)
  const seen = useRef<ReadonlySet<string>>(new Set(sent))
  const seenMemory = useRef(memory)
  useLayoutEffect(() => {
    const box = scroller.current
    const rows = transcript.current
    if (!shown || !box || !rows) return
    const current = new ReadingPlace(box, rows, memory)
    const note = () => current.note()
    const changes = new MutationObserver(() => current.changed())
    const observer = new ResizeObserver(() => current.resized())
    box.addEventListener('scroll', note, { passive: true })
    changes.observe(rows, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    })
    observer.observe(rows)
    observer.observe(box)
    place.current = current
    return () => {
      place.current = null
      changes.disconnect()
      observer.disconnect()
      box.removeEventListener('scroll', note)
    }
  }, [scroller, transcript, shown, memory])
  useLayoutEffect(() => {
    const sameSession = seenMemory.current === memory
    const fresh = sent.some((id) => !seen.current.has(id))
    seen.current = new Set(sent)
    seenMemory.current = memory
    if (fresh && sameSession) place.current?.bottom()
  }, [sent, memory])
  const shownAnswer = useRef<string | null>(null)
  useLayoutEffect(() => {
    const current = place.current
    if (!current) return
    const fresh = answer !== null && answer !== shownAnswer.current
    shownAnswer.current = answer
    if (fresh) current.answerTop(answer)
  }, [answer, shown])
  return useMemo(
    () => ({
      keep: (row: Element) => place.current?.keep(row),
      settle: () => place.current?.settle(),
      bottom: () => place.current?.bottom(),
    }),
    [],
  )
}
