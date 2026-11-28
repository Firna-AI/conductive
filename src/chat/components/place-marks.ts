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
export type Marks = readonly [Mark, ...InnerMark[]]

/** Whether an element draws no box, such as the copy text of a chip. */
const noBox = (box: DOMRect) => box.width === 0 && box.height === 0

/**
 * The first child of `parent` that ends under the top edge `edge` of the
 * scroll box, with its top. The children stand one under the other, so a
 * binary search finds it, as for the rows: a long answer can hold
 * thousands of blocks. A child that draws no box holds no place. The search
 * stops at such a child, and the scan from there passes it.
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
    if (!noBox(box) && box.bottom > edge) {
      return { element, top: box.top, index }
    }
  }
  return null
}

/**
 * The marks of the reader's place in `row`, the first row of the transcript
 * that ends under the top edge `edge` of the scroll box: the row, then at
 * each level the first element that ends under the edge. They stop at an
 * element that starts at the edge or under it, or that holds no element
 * that ends under the edge. So the last mark holds the text at the top of
 * the box. A change of size above that text, such as a picture that comes
 * higher up in the same long answer, does not move it.
 */
export function placeMarks(row: Element, edge: number): Marks {
  const top = row.getBoundingClientRect().top
  const inner: InnerMark[] = []
  let next = top < edge ? firstUnder(row, edge) : null
  while (next) {
    inner.push(next)
    next = next.top < edge ? firstUnder(next.element, edge) : null
  }
  return [{ element: row, top }, ...inner]
}
