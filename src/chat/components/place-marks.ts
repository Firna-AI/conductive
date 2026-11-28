import { noBox, readText, shows, type TextMark } from './place-text'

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
 * The reader's place at a note: the marks from the top row in view down to
 * the element at the top edge of the box, the first character of the text
 * that the reader reads there, and that top edge.
 */
export interface Reading {
  marks: Marks
  /** Null when the row shows no text that holds a place under the edge. */
  text: TextMark | null
  edge: number
}

/**
 * The first child of `parent` that the page shows and that ends under the
 * top edge `edge` of the scroll box, with its top. The children stand one
 * under the other, so a binary search finds it, as for the rows: a long
 * answer can hold thousands of blocks. A child that the page does not show
 * holds no place. The search stops at such a child, and the scan from there
 * passes it.
 */
function firstUnder(parent: Element, edge: number): InnerMark | null {
  const children = parent.children
  let [low, high] = [0, children.length]
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    const box = children[middle].getBoundingClientRect()
    if (noBox(box) || box.bottom > edge) high = middle
    else low = middle + 1
  }
  for (let index = low; index < children.length; index += 1) {
    const element = children[index]
    const box = element.getBoundingClientRect()
    if (box.bottom > edge && shows(element, box)) {
      return { element, top: box.top, index }
    }
  }
  return null
}

/**
 * The reader's place in `row`, the first row of the transcript that ends
 * under the top edge `edge` of the scroll box. The marks hold the row, then
 * at each level the first element that ends under the edge. They stop at an
 * element that starts at the edge or under it, or that holds no element
 * that ends under the edge. The text is the first character under the edge
 * of the text that the reader reads, from the last mark on. So a change of
 * size above that text, such as a picture that comes higher up in the same
 * long answer, or the picture that the top edge cuts, does not move it.
 */
export function readPlace(row: Element, edge: number): Reading {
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
    text: readText(row, last, edge),
    edge,
  }
}
