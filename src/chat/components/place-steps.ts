import type { Reading } from './place-marks'
import { shows, textTop } from './place-text'

/**
 * A step from an element down to one of its children: the index of the
 * child among the children of the element, and the tag name of the child.
 */
interface PathStep {
  index: number
  tag: string
}

/** A step of a place, with the distance of its child below the box top. */
export interface PlaceStep extends PathStep {
  offset: number
}

/**
 * The text that the reader read: the path from the row to the element that
 * holds its text, the index of that text among the child nodes of the
 * element, its character, and the distance of the top of that character
 * below the top of the box.
 */
export interface TextStep {
  path: readonly PathStep[]
  node: number
  character: number
  offset: number
}

/** The steps from the row of `reading` down to its last mark. */
export function stepsOf({ marks, edge }: Reading): PlaceStep[] {
  const [, ...inner] = marks
  return inner.map((mark) => ({
    index: mark.index,
    tag: mark.element.tagName,
    offset: mark.top - edge,
  }))
}

/**
 * The index of `child` among the children of its parent. With `from`, an
 * earlier child and its index, it counts the children after `from`, so it
 * reads no long list of children.
 */
function indexOf(child: Element, from?: { element: Element; index: number }) {
  let [element, index] = [from?.element.nextElementSibling, from?.index]
  while (element && index !== undefined) {
    index += 1
    if (element === child) return index
    element = element.nextElementSibling
  }
  return Array.from(child.parentElement?.children ?? []).indexOf(child)
}

/**
 * The step of the read text of `reading`, or null when it has none. Its
 * path follows the marks down to the deepest mark that holds the text, then
 * the elements under that mark. The text stands in the last mark or after
 * it. So when the next mark does not hold it, the child that holds it comes
 * after the next mark, and its index counts on from the index of that mark.
 */
export function textStepOf({ marks, text, edge }: Reading): TextStep | null {
  const holder = text?.node.parentElement
  if (!text || !holder) return null
  const [, ...inner] = marks
  const under: Element[] = []
  let depth = -1
  for (let at: Element | null = holder; at && depth < 0;) {
    depth = marks.findIndex(({ element }) => element === at)
    if (depth < 0) under.unshift(at)
    at = at.parentElement
  }
  if (depth < 0) return null
  const path: PathStep[] = inner
    .slice(0, depth)
    .map(({ element, index }) => ({ index, tag: element.tagName }))
  under.forEach((child, level) => {
    const from = level === 0 ? inner.at(depth) : undefined
    path.push({ index: indexOf(child, from), tag: child.tagName })
  })
  const node = Array.from(holder.childNodes).indexOf(text.node)
  return { path, node, character: text.offset, offset: text.top - edge }
}

/**
 * The element that `path` finds from `row`, or null when a step finds no
 * child of its kind, or a child that the page does not show.
 */
function follow(row: Element, path: readonly PathStep[]): Element | null {
  let element = row
  for (const { index, tag } of path) {
    const child = element.children.item(index)
    if (!child || child.tagName !== tag || !shows(child)) return null
    element = child
  }
  return element
}

/**
 * The read text of `step` in `row` now: the top of its character, with the
 * distance that it had below the top of the box. Null when that text does
 * not show there anymore.
 */
export function textAt(row: Element, step: TextStep | null) {
  const node = step && follow(row, step.path)?.childNodes.item(step.node)
  if (!step || !(node instanceof Text)) return null
  const top = textTop(node, step.character)
  return top === null ? null : { top, offset: step.offset }
}

/**
 * The deepest element that `steps` find from `row`, with its top now and
 * the distance that it had below the top of the box. `offset` is the
 * distance of the row. The steps stop at a child of another kind, such as
 * the box of a picture where the picture showed. They also stop at a child
 * that the page does not show, such as a part of a closed fold.
 */
export function stepDown(
  row: Element,
  offset: number,
  steps: readonly PlaceStep[],
) {
  let [element, distance] = [row, offset]
  for (const step of steps) {
    const child = element.children.item(step.index)
    if (!child || child.tagName !== step.tag || !shows(child)) break
    element = child
    distance = step.offset
  }
  return { top: element.getBoundingClientRect().top, offset: distance }
}
