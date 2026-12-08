/** A character of the text that the reader reads, and its top at a note. */
export interface TextMark {
  node: Text
  offset: number
  top: number
}

/** The top and the bottom edge of the scroll box, in the window. */
export interface View {
  top: number
  bottom: number
}

/** Whether a box is empty, such as the box of an element that is not drawn. */
export const noBox = (box: DOMRect) => box.width === 0 && box.height === 0

/** Whether `element` lays out inline, with no box of its own size. */
function isInlineBox(element: Element): boolean {
  const display = getComputedStyle(element).display
  return display === '' || display === 'inline'
}

/** Whether `element` stands in a line of text, such as a link or a picture. */
export function isInline(element: Element): boolean {
  const display = getComputedStyle(element).display
  return display === '' || display.startsWith('inline')
}

/** Whether `element` lays out as a block, with lines of its own. */
export function isBlock(element: Element): boolean {
  const display = getComputedStyle(element).display
  return (
    display !== '' && display !== 'contents' && !display.startsWith('inline')
  )
}

/**
 * The box of `element` as the page shows it. An inline element, such as the
 * span around a picture, can have a box smaller than the box of a picture
 * that it holds, so its box also takes in the boxes of its child elements.
 */
export function boxOf(element: Element): DOMRect {
  const own = element.getBoundingClientRect()
  if (element.childElementCount === 0 || !isInlineBox(element)) return own
  let [top, bottom] = noBox(own) ? [Infinity, -Infinity] : [own.top, own.bottom]
  for (const child of Array.from(element.children)) {
    const box = child.getBoundingClientRect()
    if (noBox(box)) continue
    top = Math.min(top, box.top)
    bottom = Math.max(bottom, box.bottom)
  }
  if (top > bottom) return own
  return DOMRect.fromRect({
    x: own.x,
    y: top,
    width: own.width,
    height: bottom - top,
  })
}

/**
 * Whether the page shows `element`: it draws a box, and nothing hides it,
 * such as a closed fold. A browser can give a box to the content of a
 * closed fold, so the box alone does not say it.
 */
export function shows(
  element: Element,
  box: DOMRect = boxOf(element),
): boolean {
  if (noBox(box)) return false
  return (
    typeof element.checkVisibility !== 'function' || element.checkVisibility()
  )
}

/** Whether the page shows the element of the text of `node`. */
export function shown(node: Text): boolean {
  const element = node.parentElement
  return !!element && shows(element)
}

/** The box of the character of `node` at `offset`, through `range`. */
function characterBox(range: Range, node: Text, offset: number): DOMRect {
  range.setStart(node, offset)
  range.setEnd(node, offset + 1)
  return range.getBoundingClientRect()
}

/** The bottom of the last line of the text of `node`, or null with none. */
export function lastLineBottom(range: Range, node: Text): number | null {
  range.selectNodeContents(node)
  const lines = range.getClientRects()
  return lines.length > 0 ? lines[lines.length - 1].bottom : null
}

/**
 * The first character of `node` that ends under the top edge `edge` of the
 * scroll box, with its top. The lines of the text stand one under the
 * other, so a binary search finds it. A character with no box, such as a
 * space at the end of a line, holds no place. The search stops at such a
 * character, and the scan from there passes it.
 */
export function characterUnder(node: Text, edge: number): TextMark | null {
  const range = node.ownerDocument.createRange()
  const bottom = lastLineBottom(range, node)
  if (bottom === null || bottom <= edge) return null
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
 * The top of the character of `node` at `offset` now, or null when its
 * text left the page, no longer reaches it, or the page hides it.
 */
export function textTop(node: Text, offset: number): number | null {
  if (!node.isConnected || offset >= node.length || !shown(node)) return null
  const box = characterBox(node.ownerDocument.createRange(), node, offset)
  return noBox(box) ? null : box.top
}
