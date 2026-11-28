/** A character of the text that the reader reads, and its top at a note. */
export interface TextMark {
  node: Text
  offset: number
  top: number
}

/** Whether a box is empty, such as the box of an element that is not drawn. */
export const noBox = (box: DOMRect) => box.width === 0 && box.height === 0

/**
 * Whether the page shows `element`: it draws a box, and nothing hides it,
 * such as a closed fold. A browser can give a box to the content of a
 * closed fold, so the box alone does not say it.
 */
export function shows(
  element: Element,
  box: DOMRect = element.getBoundingClientRect(),
): boolean {
  if (noBox(box)) return false
  return (
    typeof element.checkVisibility !== 'function' || element.checkVisibility()
  )
}

/**
 * Whether the text of `node` holds a place: the page shows its element,
 * and no chip or picture holds it. The box of a picture shows its label
 * only until the picture comes, so its text holds no place.
 */
function holdsPlace(node: Text): boolean {
  const element = node.parentElement
  if (!element || element.closest('[data-mention]')) return false
  return shows(element)
}

/** The box of the character of `node` at `offset`, through `range`. */
function characterBox(range: Range, node: Text, offset: number): DOMRect {
  range.setStart(node, offset)
  range.setEnd(node, offset + 1)
  return range.getBoundingClientRect()
}

/**
 * The first character of `node` that ends under the top edge `edge` of the
 * scroll box, with its top. The lines of the text stand one under the
 * other, so a binary search finds it. A character with no box, such as a
 * space at the end of a line, holds no place. The search stops at such a
 * character, and the scan from there passes it.
 */
function characterUnder(node: Text, edge: number): TextMark | null {
  const range = node.ownerDocument.createRange()
  range.selectNodeContents(node)
  const lines = range.getClientRects()
  const last = lines.length > 0 ? lines[lines.length - 1] : null
  if (!last || last.bottom <= edge) return null
  let [low, high] = [0, node.length]
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    const box = characterBox(range, node, middle)
    if (noBox(box) || box.bottom > edge) high = middle
    else low = middle + 1
  }
  for (let offset = low; offset < node.length; offset += 1) {
    const box = characterBox(range, node, offset)
    if (!noBox(box) && box.bottom > edge) return { node, offset, top: box.top }
  }
  return null
}

/**
 * The first character under the top edge `edge` of the scroll box of the
 * text of `row` that holds a place, from `start` on: the text in `start`
 * first, then the text after it. Null when the row has no such text, such
 * as an answer that ends with a picture.
 */
export function readText(
  row: Element,
  start: Element,
  edge: number,
): TextMark | null {
  const walker = row.ownerDocument.createTreeWalker(row, NodeFilter.SHOW_TEXT)
  walker.currentNode = start
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!(node instanceof Text) || !holdsPlace(node)) continue
    const mark = characterUnder(node, edge)
    if (mark) return mark
  }
  return null
}

/**
 * The top of the character of `node` at `offset` now, or null when its
 * text left the page, no longer reaches it, or no longer holds a place.
 */
export function textTop(node: Text, offset: number): number | null {
  if (!node.isConnected || offset >= node.length || !holdsPlace(node)) {
    return null
  }
  const box = characterBox(node.ownerDocument.createRange(), node, offset)
  return noBox(box) ? null : box.top
}
