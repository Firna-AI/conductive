import type { Reading } from './place-marks'
import { boxOf, shows, textTop } from './place-text'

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
 * The point that the reader read: the path from the row to the element of
 * the point, and the distance of the top of the point below the top of the
 * box. For a character of text, the element holds the text, and the step
 * also gives the index of the text among the child nodes of the element,
 * and the character. For a chip or a picture, the element is its span.
 */
export type PointStep =
  | {
      kind: 'text'
      path: readonly PathStep[]
      node: number
      character: number
      offset: number
    }
  | { kind: 'box'; path: readonly PathStep[]; offset: number }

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
 * The path from the row of `marks` down to `target`, an element of the row.
 * It follows the marks down to the deepest mark that holds the target,
 * then the elements under that mark. The target often comes after the next
 * mark, such as the text under a picture, so the index of the child that
 * holds it counts on from the index of that mark, with no search of a long
 * list. Null when no mark holds the target.
 */
function pathTo(marks: Reading['marks'], target: Element): PathStep[] | null {
  const [, ...inner] = marks
  const under: Element[] = []
  let depth = -1
  for (let at: Element | null = target; at && depth < 0;) {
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
  return path
}

/** The step of the point of `reading`, or null when it has none. */
export function pointStepOf({ marks, point, edge }: Reading): PointStep | null {
  if (!point) return null
  const offset = point.top - edge
  if (point.kind === 'box') {
    const path = pathTo(marks, point.element)
    return path ? { kind: 'box', path, offset } : null
  }
  const holder = point.node.parentElement
  const path = holder ? pathTo(marks, holder) : null
  if (!holder || !path) return null
  const node = Array.from(holder.childNodes).indexOf(point.node)
  return { kind: 'text', path, node, character: point.offset, offset }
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
 * The point of `step` in `row` now: its top, with the distance that it had
 * below the top of the box. Null when that point does not show there
 * anymore.
 */
export function pointAt(row: Element, step: PointStep | null) {
  const element = step ? follow(row, step.path) : null
  if (!step || !element) return null
  if (step.kind === 'box')
    return { top: boxOf(element).top, offset: step.offset }
  const node = element.childNodes.item(step.node)
  const top = node instanceof Text ? textTop(node, step.character) : null
  return top === null ? null : { top, offset: step.offset }
}

/**
 * The deepest element that `steps` find from `row`, with its top and its
 * bottom now, and the distance that it had below the top of the box.
 * `offset` is the distance of the row. The steps stop at a child of another
 * kind, such as the box of a picture where the picture showed. They also
 * stop at a child that the page does not show, such as a part of a closed
 * fold.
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
  const { top, bottom } = boxOf(element)
  return { top, bottom, offset: distance }
}
