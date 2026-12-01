import {
  boxOf,
  characterUnder,
  isBlock,
  lastLineBottom,
  noBox,
  shown,
  shows,
  textTop,
  type View,
} from './place-text'

/**
 * The point that the reader reads at the top of the scroll box, with its top
 * at a note: a character of text, or the box of a chip or a picture.
 */
export type Point =
  | { kind: 'text'; node: Text; offset: number; top: number }
  | { kind: 'box'; element: Element; top: number }

/** A part of a row that can hold a point: a text, or a chip or a picture. */
type Part = Text | Element

/** Whether a node is a part: a text, or a chip or a picture. */
const isPart = (node: Node): node is Part =>
  node instanceof Text ||
  (node instanceof Element && node.matches('[data-mention]'))

/**
 * A walker of the parts of `root` in their order. A chip or a picture, in a
 * `data-mention` span, is one part, and the walker passes the nodes in it:
 * the box of a picture shows its label only until the picture comes, so
 * the text in it holds no point.
 */
function walkerOf(root: Element): TreeWalker {
  return root.ownerDocument.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) => {
        const holder = node.parentElement?.closest('[data-mention]')
        return holder && root.contains(holder) && holder !== root
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT
      },
    },
  )
}

/** The parts that `walker` gives from `first` on, in their order. */
function* partsFrom(walker: TreeWalker, first: Node | null): Generator<Part> {
  for (let node = first; node; node = walker.nextNode()) {
    if (isPart(node)) yield node
  }
}

/** The first node of `walker` after `node` and the nodes in it, or null. */
function nodeAfter(walker: TreeWalker, node: Node): Node | null {
  walker.currentNode = node
  for (;;) {
    const sibling = walker.nextSibling()
    if (sibling) return sibling
    if (!walker.parentNode()) return null
  }
}

/** The bottom of a part, or null when it draws nothing. */
function bottomOf(range: Range, part: Part): number | null {
  if (part instanceof Text) return lastLineBottom(range, part)
  const box = boxOf(part)
  return noBox(box) ? null : box.bottom
}

/**
 * What a part gives as the point: a point, `'out'` when it starts under the
 * view, or `'pass'` when it holds no point. A text holds the first character
 * whose line ends under the top edge. A chip or a picture holds a point only
 * when it starts at the edge or under it, because a picture that the edge
 * cuts can change its height and move its top.
 */
function pointIn(part: Part, view: View): Point | 'out' | 'pass' {
  if (part instanceof Text) {
    const mark = shown(part) ? characterUnder(part, view.top) : null
    if (!mark) return 'pass'
    return mark.top < view.bottom ? { kind: 'text', ...mark } : 'out'
  }
  const box = boxOf(part)
  if (box.top < view.top || !shows(part, box)) return 'pass'
  if (box.top >= view.bottom) return 'out'
  return { kind: 'box', element: part, top: box.top }
}

/**
 * The first point of `parts` in view, or a found null when the first part
 * that holds one is out of view. Null when no part holds a point.
 */
function firstPoint(
  parts: Iterable<Part>,
  view: View,
): { point: Point | null } | null {
  for (const part of parts) {
    const point = pointIn(part, view)
    if (point === 'out') return { point: null }
    if (point !== 'pass') return { point }
  }
  return null
}

/**
 * The parts of `block` from the first one that ends under the top edge
 * `edge`. They stand in their order, line after line, so a binary search
 * finds it. A part that draws nothing stops the search.
 */
function partsUnder(block: Element, edge: number): Part[] {
  const parts = [...partsFrom(walkerOf(block), block)]
  const range = block.ownerDocument.createRange()
  let [low, high] = [0, parts.length]
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    const bottom = bottomOf(range, parts[middle])
    if (bottom === null || bottom > edge) high = middle
    else low = middle + 1
  }
  return parts.slice(low)
}

/** The nearest element from `start` up to `row` that lays out as a block. */
function blockOf(row: Element, start: Element): Element {
  for (
    let at: Element | null = start;
    at && at !== row;
    at = at.parentElement
  ) {
    if (isBlock(at)) return at
  }
  return row
}

/**
 * The point that the reader reads at the top of `view` in `row`, from the
 * block that holds `start` on: the first text, chip, or picture under the
 * top edge, in their order. When the edge cuts that block, its parts count
 * from its start, so the text before a picture in the same paragraph
 * counts. Then the parts after it count, such as the text or the next
 * picture under a picture that the edge cuts. Null when the first such
 * part is out of view, such as when a picture fills the view, or when the
 * row has none. Then the next row in view can hold the point, as
 * `readRows` says, else the keeper holds the deepest mark.
 */
export function readPoint(
  row: Element,
  start: Element,
  view: View,
): Point | null {
  const block = blockOf(row, start)
  const walker = walkerOf(row)
  if (block.getBoundingClientRect().top >= view.top) {
    walker.currentNode = block
    const first = walker.nextNode()
    return firstPoint(partsFrom(walker, first), view)?.point ?? null
  }
  const inBlock = firstPoint(partsUnder(block, view.top), view)
  if (inBlock) return inBlock.point
  if (block === row) return null
  const after = nodeAfter(walker, block)
  return firstPoint(partsFrom(walker, after), view)?.point ?? null
}

/**
 * Whether a text, chip, or picture of `element` shows in `view`: a line of
 * text, or the box of a chip or a picture, that reaches into it. A part that
 * the page hides does not count. The parts stand line after line, so the
 * first part that the page shows and that ends under the top edge decides.
 */
export function readsIn(element: Element, view: View): boolean {
  for (const part of partsUnder(element, view.top)) {
    if (part instanceof Text) {
      const mark = shown(part) ? characterUnder(part, view.top) : null
      if (mark) return mark.top < view.bottom
      continue
    }
    const box = boxOf(part)
    if (shows(part, box) && box.bottom > view.top) return box.top < view.bottom
  }
  return false
}

/**
 * The top of `point` now, or null when it left the page, no longer reaches
 * its character, or the page hides it.
 */
export function pointTop(point: Point): number | null {
  if (point.kind === 'text') return textTop(point.node, point.offset)
  const { element } = point
  if (!element.isConnected) return null
  const box = boxOf(element)
  return shows(element, box) ? box.top : null
}
