import {
  createContext,
  useLayoutEffect,
  useMemo,
  useRef,
  type RefObject,
} from 'react'
import {
  itemRowKey,
  placeAt,
  revealRowTop,
  showPlace,
  type PlaceMemory,
} from './chat-place'
import { readPlace, type Reading } from './place-marks'
import { shows, textTop } from './place-text'

/** What a part of the chat asks of the keeper of the reader's place. */
export interface RowKeeper {
  /**
   * Keeps this row in place through the next `settle`, also at the bottom
   * of the chat, such as the line of a fold that the user toggles.
   */
  keep(row: Element): void
  /** Moves the chat by the distance that the kept row moved since then. */
  settle(): void
}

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
 * A place to keep: the reading of a note, with the marks from a row down to
 * the text that the reader reads, and the rows above that row then.
 */
interface Kept extends Reading {
  above: readonly Element[]
}

const topOf = (element: Element) => element.getBoundingClientRect().top
const heightOf = (element: Element) => element.getBoundingClientRect().height

/**
 * The reversed box counts its scroll position up to 0 at the bottom. A
 * pixel of rounding still counts as the bottom.
 */
const atBottom = (scroller: HTMLElement) => scroller.scrollTop >= -1

/**
 * Keeps the row that the reader reads in place for every change of size of
 * the transcript. The chat scrolls in a box that keeps its bottom in place,
 * and a browser keeps the read row only while the old distance from the
 * bottom fits the new range. So at each scroll, while the reader is scrolled
 * up, the keeper notes the top row in view, with the marks of its elements
 * down to the first character of the text at the top of the box. After each
 * change of size, it moves the chat by the distance that this character
 * moved, else the deepest mark that the page still shows. That distance is
 * zero where the browser kept the text. So a change of size above that
 * text, also in the same long answer, moves nothing. At the bottom it notes
 * no row, so the newest message stays in view.
 */
class ReadingPlace implements RowKeeper {
  private readonly scroller: HTMLElement
  private readonly transcript: HTMLElement
  private kept: Kept | null = null
  /** The height of the transcript at the last `settle`. */
  private height: number
  private readonly memory: PlaceMemory | null

  /**
   * Shows the place that `memory` kept for the shown session, or the bottom
   * when it kept none, then keeps the place there at each note.
   */
  constructor(
    scroller: HTMLElement,
    transcript: HTMLElement,
    memory: PlaceMemory | null,
  ) {
    this.scroller = scroller
    this.transcript = transcript
    this.memory = memory
    this.height = heightOf(transcript)
    if (memory) showPlace(scroller, transcript, memory.read())
    this.note()
  }

  /**
   * Notes the top row in view, or no row at the bottom, and keeps it as the
   * place of the session. While a change of size waits for `settle`, the row
   * noted before it stays.
   */
  note(): void {
    if (heightOf(this.transcript) !== this.height) return
    this.notePlace()
  }

  keep(row: Element): void {
    const marks: Kept['marks'] = [{ element: row, top: topOf(row) }]
    this.kept = { marks, text: null, edge: topOf(this.scroller), above: [] }
  }

  settle(): void {
    const moved = this.kept ? this.moved(this.kept) : null
    if (moved !== null) this.scroller.scrollTop += moved
    this.height = heightOf(this.transcript)
    this.note()
  }

  /**
   * Shows the bottom of the chat, such as after the user sends a message.
   * No row stays kept, so the change of size that follows keeps the bottom.
   */
  bottom(): void {
    this.kept = null
    this.scroller.scrollTop = 0
    this.memory?.write(placeAt(null))
  }

  /**
   * Shows the top of the agent message with the ID `id`, with the room of
   * the transcript above it, while the chat is at the bottom. A message
   * whose top shows at the bottom keeps the bottom. A reader higher up stays.
   */
  answerTop(id: string): void {
    if (!atBottom(this.scroller)) return
    const room = Number.parseFloat(getComputedStyle(this.transcript).paddingTop)
    revealRowTop(
      this.scroller,
      this.transcript,
      itemRowKey(id),
      Number.isFinite(room) ? room : 0,
    )
    // The scroll keeps this place, also through a change of size that waits.
    this.notePlace()
  }

  /** A size changed: the transcript's, which settles, or the box's. */
  resized(): void {
    if (heightOf(this.transcript) !== this.height) this.settle()
    else this.note()
  }

  /**
   * Keeps the top row in view, with the text at the top of the box, or no
   * row at the bottom, as the place.
   */
  private notePlace(): void {
    this.kept = atBottom(this.scroller) ? null : this.topPlace()
    this.memory?.write(placeAt(this.kept))
  }

  /**
   * The first row of the transcript whose bottom shows in the box, with the
   * marks of its elements down to the text at the top of the box, and that
   * text.
   */
  private topPlace(): Kept | null {
    const rows = Array.from(this.transcript.children)
    const edge = topOf(this.scroller)
    let [low, high] = [0, rows.length]
    while (low < high) {
      const middle = Math.floor((low + high) / 2)
      if (rows[middle].getBoundingClientRect().bottom > edge) high = middle
      else low = middle + 1
    }
    const row = rows.at(low)
    if (!row) return null
    return { ...readPlace(row, edge), above: rows.slice(0, low) }
  }

  /**
   * How far the kept place moved since the note: its character of text,
   * else its deepest mark that the page still shows, such as the link of a
   * picture whose box left, else the row that took the place of its row.
   * Null when none shows.
   */
  private moved(kept: Kept): number | null {
    const { text } = kept
    const top = text ? textTop(text.node, text.offset) : null
    if (text && top !== null) return top - text.top
    const mark = kept.marks.findLast(
      ({ element }) => element.isConnected && shows(element),
    )
    if (mark) return topOf(mark.element) - mark.top
    const row = this.successor(kept)
    return row ? topOf(row) - kept.marks[0].top : null
  }

  /**
   * The row that took the place of a kept row that left the transcript,
   * such as the fold that took the work of an ended turn: the row after the
   * nearest row above it that stays.
   */
  private successor(kept: Kept): Element | null {
    const stays = kept.above.findLast(
      (row) => row.parentElement === this.transcript,
    )
    return stays?.nextElementSibling ?? null
  }
}

/**
 * The keeper of the reader's place in a chat. It notes the read row at each
 * scroll of `scroller`, and settles after each change of size that a
 * `ResizeObserver` sees in `transcript` or in `scroller`. `shown` says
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
    const observer = new ResizeObserver(() => current.resized())
    box.addEventListener('scroll', note, { passive: true })
    observer.observe(rows)
    observer.observe(box)
    place.current = current
    return () => {
      place.current = null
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
