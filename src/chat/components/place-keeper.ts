import {
  itemRowKey,
  placeAt,
  revealRowTop,
  showPlace,
  type PlaceMemory,
} from './chat-place'
import { readRows, type Reading } from './place-marks'
import { pointTop } from './place-point'
import { boxOf, shows } from './place-text'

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

/**
 * A place to keep: the reading of a note, with the marks from a row down to
 * the point that the reader reads, and the rows above that row then.
 */
interface Kept extends Reading {
  above: readonly Element[]
}

const topOf = (element: Element) => element.getBoundingClientRect().top
const heightOf = (element: Element) => element.getBoundingClientRect().height
const widthOf = (element: Element) => element.getBoundingClientRect().width

/**
 * The reversed box counts its scroll position up to 0 at the bottom. A
 * pixel of rounding still counts as the bottom.
 */
const atBottom = (scroller: HTMLElement) => scroller.scrollTop >= -1

/**
 * Keeps the point that the reader reads in place for every change of size
 * of the transcript. The chat scrolls in a box that keeps its bottom in
 * place, and a browser keeps the read point only while the old distance
 * from the bottom fits the new range. So at each scroll, while the reader
 * is scrolled up, the keeper notes the row that holds the point at the top
 * of the box, with the marks of its elements down to that point: a
 * character of text, or a chip or a picture under a picture that the top
 * cuts, also in the next row, as `readRows` says. After each change of
 * size, it moves the chat by the distance that this point moved, else the
 * deepest mark that the page still shows. That distance is zero where the
 * browser kept the point. So a change of size above that point, also in the
 * same long answer, moves nothing. At the bottom it notes no row, so the
 * newest message stays in view.
 */
export class ReadingPlace implements RowKeeper {
  private readonly scroller: HTMLElement
  private readonly transcript: HTMLElement
  private kept: Kept | null = null
  /** The height of the transcript at the last `settle`. */
  private height: number
  /**
   * The width of the transcript at the last `settle`. A change of width can
   * wrap the text again at the same height.
   */
  private width: number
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
    this.width = widthOf(transcript)
    if (memory) showPlace(scroller, transcript, memory.read())
    this.note()
  }

  /**
   * Notes the top row in view, or no row at the bottom, and keeps it as the
   * place of the session. While a change of height waits for `settle`, the
   * row noted before it stays. A change of width alone notes again, so a
   * scroll in the same frame keeps the scroll of the reader.
   */
  note(): void {
    if (heightOf(this.transcript) !== this.height) return
    this.notePlace()
  }

  keep(row: Element): void {
    const marks: Kept['marks'] = [{ element: row, top: topOf(row) }]
    this.kept = { marks, point: null, edge: topOf(this.scroller), above: [] }
  }

  settle(): void {
    const moved = this.kept ? this.moved(this.kept) : null
    if (moved !== null) this.scroller.scrollTop += moved
    this.height = heightOf(this.transcript)
    this.width = widthOf(this.transcript)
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
    if (this.sizeChanged()) this.settle()
    else this.note()
  }

  /**
   * The page changed in the transcript, such as by output or by a picture
   * that came. While a place is kept, a change of size settles at once, in
   * the task of the change. A scroll of the reader in the same frame comes
   * after it, so its note finds the new height and keeps that scroll. At
   * the bottom no place is kept, so output that streams there costs no
   * layout here. A size that changes with no change of the page, such as of
   * a picture that its browser decodes, settles at `resized`.
   */
  changed(): void {
    if (this.kept && this.sizeChanged()) this.settle()
  }

  /** Whether the size of the transcript changed since the last `settle`. */
  private sizeChanged(): boolean {
    const { transcript } = this
    return (
      heightOf(transcript) !== this.height || widthOf(transcript) !== this.width
    )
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
   * The row of the transcript that holds the place at the top of the box,
   * with the marks of its elements down to the point there, and that point,
   * as `readRows` says.
   */
  private topPlace(): Kept | null {
    const rows = Array.from(this.transcript.children)
    const box = this.scroller.getBoundingClientRect()
    const read = readRows(rows, { top: box.top, bottom: box.bottom })
    if (!read) return null
    return { ...read.reading, above: rows.slice(0, read.index) }
  }

  /**
   * How far the kept place moved since the note: its point, else its
   * deepest mark that the page still shows, such as the link of a picture
   * whose box left, else the row that took the place of its row. Null when
   * none shows.
   */
  private moved(kept: Kept): number | null {
    const { point } = kept
    const top = point ? pointTop(point) : null
    if (point && top !== null) return top - point.top
    const mark = kept.marks.findLast(
      ({ element }) => element.isConnected && shows(element),
    )
    if (mark) return boxOf(mark.element).top - mark.top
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
