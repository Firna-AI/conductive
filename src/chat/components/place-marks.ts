import { readPoint, type Point } from './place-point'
import { boxOf, isInline, noBox, shows, type View } from './place-text'

/** An element of the transcript, and its top in the window at a note. */
interface Mark {
  element: Element
  top: number
}

/**
 * A mark in the element of the mark before it, with the index of its
 * element among the children of that element.
 */
interface InnerMark extends Mark {
  index: number
}

/** The marks of a place: its row, then each mark in the one before it. */
type Marks = readonly [Mark, ...InnerMark[]]

/**
 * The reader's place at a note: the marks from the row that holds it down
 * to the element at the top edge of the box, the point that the reader
 * reads there, and that top edge.
 */
export interface Reading {
  marks: Marks
  /** Null when no point of the row shows in view under the edge. */
  point: Point | null
  edge: number
}

/**
 * The first child of `parent` that the page shows and that ends under the
 * top edge `edge` of the scroll box, with its top. Blocks stand one under
 * the other, so a binary search finds it, as for the rows: a long answer
 * can hold thousands of blocks. The inline parts of a paragraph share
 * lines, and a part beside a taller one ends higher, so they are read in
 * their order. A child that the page does not show holds no place. The
 * search stops at such a child, and the scan from there passes it.
 * `boxOf` gives each box, so the span around a picture ends where its
 * picture ends.
 */
function firstUnder(parent: Element, edge: number): InnerMark | null {
  const children = parent.children
  const first = children.item(0)
  let [low, high] = [0, first && isInline(first) ? 0 : children.length]
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    const box = boxOf(children[middle])
    if (noBox(box) || box.bottom > edge) high = middle
    else low = middle + 1
  }
  for (let index = low; index < children.length; index += 1) {
    const element = children[index]
    const box = boxOf(element)
    if (box.bottom > edge && shows(element, box)) {
      return { element, top: box.top, index }
    }
  }
  return null
}

/**
 * The reader's place in `row`, a row of the transcript that ends under the
 * top edge of `view`, the scroll box. The marks hold the row, then at each
 * level the first element that ends under the edge. They stop at an element
 * that starts at the edge or under it, or that holds no element that ends
 * under the edge. The point is the first text, chip, or picture in view
 * under the edge, from the block of the last mark on, as `readPoint` says.
 * So a change of size above that point, such as a picture that comes
 * higher up in the same long answer, or the picture that the top edge
 * cuts, does not move it.
 * @internal Exported for tests.
 */
export function readPlace(row: Element, view: View): Reading {
  const edge = view.top
  const top = row.getBoundingClientRect().top
  const inner: InnerMark[] = []
  let next = top < edge ? firstUnder(row, edge) : null
  while (next) {
    inner.push(next)
    next = next.top < edge ? firstUnder(next.element, edge) : null
  }
  const last = inner.at(-1)?.element ?? row
  return {
    marks: [{ element: row, top }, ...inner],
    point: readPoint(row, last, view),
    edge,
  }
}

/**
 * The reader's place in `rows`, the rows of the transcript, at the top of
 * `view`: the reading of the first row that ends under the top edge, and
 * the index of that row. When that row shows no point in view under the
 * edge, such as when the edge cuts a picture that ends an answer, the next
 * row that shows a point in view holds the place. So a change of size of
 * the part that the edge cuts moves nothing under it. Null when no row
 * ends under the edge.
 */
export function readRows(
  rows: readonly Element[],
  view: View,
): { reading: Reading; index: number } | null {
  let [low, high] = [0, rows.length]
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (rows[middle].getBoundingClientRect().bottom > view.top) high = middle
    else low = middle + 1
  }
  const row = rows.at(low)
  if (!row) return null
  const reading = readPlace(row, view)
  for (let index = low + 1; !reading.point && index < rows.length; index++) {
    if (rows[index].getBoundingClientRect().top >= view.bottom) break
    const next = readPlace(rows[index], view)
    if (next.point) return { reading: next, index }
  }
  return { reading, index: low }
}
