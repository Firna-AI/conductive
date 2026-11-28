// The blocks of a row of the transcript, such as the paragraphs of a long
// answer, for the browser layout of `layOutChat` in the tests of the
// reader's place. happy-dom lays out nothing.

/** The height of a block of a row, or undefined for an element that is none. */
export type BlockHeight = (element: Element) => number | undefined

/**
 * The box of an element inside a block, from the box of the block, or
 * undefined when the element takes the box of the block.
 */
export type InnerBox = (element: Element, block: DOMRect) => DOMRect | undefined

/**
 * The height of each paragraph whose text `heights` names, as the blocks of
 * `layOutChat`, such as the paragraphs of a long answer.
 */
export function paragraphHeights(
  heights: ReadonlyMap<string, number>,
): BlockHeight {
  return (element) =>
    element.tagName === 'P' ? heights.get(element.textContent ?? '') : undefined
}

/**
 * The blocks of `row`: the elements in it that `blockHeight` gives a height,
 * none inside another, in their order.
 */
export function blocksOf(row: Element, blockHeight: BlockHeight): Element[] {
  const blocks: Element[] = []
  for (const element of Array.from(row.querySelectorAll('*'))) {
    if (blocks.at(-1)?.contains(element)) continue
    if (blockHeight(element) !== undefined) blocks.push(element)
  }
  return blocks
}

/**
 * The box of `element` in a row whose top is at `y`, from the blocks of the
 * row, one under the other: the box of the block that holds it, or the box
 * that `innerBox` gives it there, the box from its first block to its last,
 * or an empty box. Null when the row has no blocks, so the element takes
 * the box of the row.
 */
export function blockBox(
  element: Element,
  row: Element,
  y: number,
  blockHeight: BlockHeight,
  innerBox: InnerBox = () => undefined,
): DOMRect | null {
  const blocks = blocksOf(row, blockHeight)
  if (blocks.length === 0) return null
  let [top, first, last] = [y, Number.NaN, y]
  for (const block of blocks) {
    const height = blockHeight(block) ?? 0
    if (block.contains(element)) {
      const box = DOMRect.fromRect({ y: top, height })
      return block === element ? box : (innerBox(element, box) ?? box)
    }
    if (element.contains(block)) {
      if (Number.isNaN(first)) first = top
      last = top + height
    }
    top += height
  }
  if (Number.isNaN(first)) return new DOMRect()
  return DOMRect.fromRect({ y: first, height: last - first })
}
