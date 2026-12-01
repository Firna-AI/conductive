import { rowKeyAttribute } from './chat-place'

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
 * The blocks of each fold that is a row, such as the work fold of an ended
 * turn: its line, 40 px high, and each step of its list, 40 px high while
 * the fold is open. A closed fold gives its steps no height, as a browser
 * lays out a closed `<details>`.
 */
export const rowFoldBlocks: BlockHeight = (element) => {
  const fold = element.closest('details')
  if (!fold?.parentElement?.hasAttribute(rowKeyAttribute)) return undefined
  if (element.tagName === 'SUMMARY' && element.parentElement === fold) {
    return 40
  }
  const step =
    element.tagName === 'LI' && element.parentElement?.parentElement === fold
  if (!step) return undefined
  return fold.open ? 40 : 0
}

/**
 * The label of each fold line, its `<summary>`: the elements in the line,
 * such as its icons, stand in the top 20 px of the block that holds them,
 * as the label of a line 40 px high does, beside the text of the line.
 */
export const foldLineLabels: InnerBox = (element, block) =>
  element.closest('summary')
    ? DOMRect.fromRect({ y: block.top, width: block.width, height: 20 })
    : undefined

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
 * the box of the row. Each block, and each element that holds blocks, is
 * `width` wide. So a block of no height, such as a step of a closed fold,
 * still has a box, as a browser gives the content of a closed fold.
 */
export function blockBox(
  element: Element,
  row: Element,
  y: number,
  blockHeight: BlockHeight,
  innerBox: InnerBox = () => undefined,
  width = 0,
): DOMRect | null {
  const blocks = blocksOf(row, blockHeight)
  if (blocks.length === 0) return null
  let [top, first, last] = [y, Number.NaN, y]
  for (const block of blocks) {
    const height = blockHeight(block) ?? 0
    if (block.contains(element)) {
      const box = DOMRect.fromRect({ y: top, width, height })
      return block === element ? box : (innerBox(element, box) ?? box)
    }
    if (element.contains(block)) {
      if (Number.isNaN(first)) first = top
      last = top + height
    }
    top += height
  }
  if (Number.isNaN(first)) return new DOMRect()
  return DOMRect.fromRect({ y: first, width, height: last - first })
}
