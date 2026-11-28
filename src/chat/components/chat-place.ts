import type { TabPlaces } from '../../app/tab-places'
import type { Reading } from './place-marks'
import {
  pointAt,
  pointStepOf,
  stepDown,
  stepsOf,
  type PlaceStep,
  type PointStep,
} from './place-steps'

/** The place of a reader at a row of the transcript. */
interface RowPlace {
  kind: 'row'
  row: string
  offset: number
  steps: readonly PlaceStep[]
  point: PointStep | null
}

/**
 * Where the reader left the chat of a session: at the bottom, or at a row of
 * the transcript, by the key of the row and the distance of its top below the
 * top of the box. The distance is negative when the row starts above the box.
 * The steps lead from the row down to the element at the top of the box, and
 * the point step to the point that the reader read there: a character of
 * text, or a chip or a picture under a picture that the top cut. So that
 * point shows at its place again, also when a picture above it in the same
 * row draws its box again, with another height.
 */
export type ChatPlace = { kind: 'bottom' } | RowPlace

/** The kept place of the shown session, which the keeper reads and writes. */
export interface PlaceMemory {
  read(): ChatPlace | undefined
  write(place: ChatPlace): void
}

/** The places of the session tabs of one chat, by session ID. */
export type ChatPlaces = TabPlaces<ChatPlace>

/** The attribute that holds the key of each row of the transcript. */
export const rowKeyAttribute = 'data-row'

/** The key of the row of the transcript item with the ID `id`. */
export const itemRowKey = (id: string) => `item:${id}`

const bottom: ChatPlace = { kind: 'bottom' }

/** The memory of the place of `sessionId` in `places`. */
export function placeMemory(
  places: ChatPlaces,
  sessionId: string,
): PlaceMemory {
  return {
    read: () => places.get(sessionId),
    write: (place) => places.set(sessionId, place),
  }
}

/** `row`, or the first row after it with a key. */
function keyedFrom(row: Element | null): Element | null {
  let current = row
  while (current && !current.hasAttribute(rowKeyAttribute)) {
    current = current.nextElementSibling
  }
  return current
}

/**
 * The place of the reader of `reading`, from the positions of its note, or
 * the bottom when `reading` is null. A row with no key, such as the line of
 * an earlier page that loads, gives its place to the next row with a key,
 * with no steps.
 */
export function placeAt(reading: Reading | null): ChatPlace {
  const row = reading?.marks[0].element ?? null
  const keyed = keyedFrom(row)
  const key = keyed?.getAttribute(rowKeyAttribute)
  if (!reading || !keyed || !key) return bottom
  if (keyed !== row) {
    const offset = keyed.getBoundingClientRect().top - reading.edge
    return { kind: 'row', row: key, offset, steps: [], point: null }
  }
  return {
    kind: 'row',
    row: key,
    offset: reading.marks[0].top - reading.edge,
    steps: stepsOf(reading),
    point: pointStepOf(reading),
  }
}

/** The row of `transcript` with the key `key`, if it shows. */
function rowOf(transcript: Element, key: string): Element | null {
  for (const row of Array.from(transcript.children)) {
    if (row.getAttribute(rowKeyAttribute) === key) return row
  }
  return null
}

/**
 * Shows `place` in `scroller`, with the text that the reader read at the
 * top of the box at its place again. When that text no longer shows, the
 * deepest element of its steps that shows takes its place. The box keeps
 * its bottom in place, so
 * a scroll position of 0 is the bottom. A row that the transcript no longer
 * shows, such as a run of tool calls that a work fold took, gives the
 * bottom, because a guess at another row can show a place that the reader
 * never read.
 */
export function showPlace(
  scroller: HTMLElement,
  transcript: Element,
  place: ChatPlace | undefined,
): void {
  const row = place?.kind === 'row' ? rowOf(transcript, place.row) : null
  if (!row || place?.kind !== 'row') {
    scroller.scrollTop = 0
    return
  }
  const { top, offset } =
    pointAt(row, place.point) ?? stepDown(row, place.offset, place.steps)
  scroller.scrollTop += top - (scroller.getBoundingClientRect().top + offset)
}

/**
 * Shows the top of the row of `transcript` with the key `key`, with `room`
 * above it, only when that top is above `scroller`. A top that shows, such
 * as of a row that fits at the bottom, moves nothing. A pixel of rounding
 * still counts as shown.
 */
export function revealRowTop(
  scroller: HTMLElement,
  transcript: Element,
  key: string,
  room: number,
): void {
  const row = rowOf(transcript, key)
  if (!row) return
  const top = scroller.getBoundingClientRect().top
  const rowTop = row.getBoundingClientRect().top
  if (rowTop >= top - 1) return
  scroller.scrollTop += rowTop - (top + room)
}
