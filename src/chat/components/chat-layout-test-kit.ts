import { act } from 'react'
import { onTestFinished, vi } from 'vitest'
import { byText, queryByLabel } from '../../test-support/dom-queries'
import {
  blockBox,
  blocksOf,
  type BlockHeight,
  type InnerBox,
} from './block-layout-test-kit'
import { rowKeyAttribute } from './chat-place'

// A browser layout of the reversed scroll box of the chat, for the tests of
// the reader's place. happy-dom lays out nothing.

/** The scroll box of the chat and its transcript, while a transcript shows. */
function chatBoxOf(
  label: string,
): { scroller: HTMLElement; transcript: HTMLElement } | null {
  const scroller = queryByLabel(label)?.firstElementChild
  const transcript = scroller?.firstElementChild
  if (!(scroller instanceof HTMLElement && transcript instanceof HTMLElement)) {
    return null
  }
  const rows = transcript.querySelector(`:scope > [${rowKeyAttribute}]`)
  return rows ? { scroller, transcript } : null
}

/**
 * Whether `element` is in the content of a closed fold: in a closed
 * `<details>`, outside its line, its `<summary>`.
 */
function inClosedFold(element: Element): boolean {
  for (
    let fold = element.parentElement?.closest('details');
    fold;
    fold = fold.parentElement?.closest('details')
  ) {
    const line = fold.querySelector(':scope > summary')
    if (!fold.open && !line?.contains(element)) return true
  }
  return false
}

/**
 * Lays the chat out as a browser lays out its reversed scroll box: the box
 * shows 120 px from 100 px down, each row of the transcript is 40 px high,
 * or as high as `rowHeight` gives, and the scroll position counts up from
 * the bottom to 0. A row's top follows the rows below it. A browser keeps
 * each position in the range, and a new box, such as after the chat shows
 * again, starts at the bottom. `label` names the chat, "Chat" by default.
 *
 * `blockHeight` gives the height of each block of a row, such as each
 * paragraph of an answer. A row with blocks holds them one under the other
 * from its top, and is as high as they are together. Each element in such
 * a row takes the box of the block that holds it, or the box that
 * `innerBox` gives it there, else the box of the blocks that it holds, else
 * an empty box. Its text stands on one line with the box of its element.
 * Each element in another row takes the box of its row, and its text has
 * no box. With `charactersPerLine`, the text of a block wraps on lines of
 * 20 px with that many characters each, from the top of its element.
 * `width` gives the width of the transcript and of each block, 0 by
 * default.
 *
 * As a browser, `checkVisibility()` says that the content of a closed fold
 * does not show, while that content keeps its box. happy-dom checks only
 * the `display` of an element and of its parents.
 */
export function layOutChat(
  options: {
    label?: string
    rowHeight?: (row: Element) => number
    blockHeight?: BlockHeight
    innerBox?: InnerBox
    charactersPerLine?: () => number
    width?: () => number
  } = {},
) {
  const [top, height] = [100, 120]
  const label = options.label ?? 'Chat'
  const blockHeight = options.blockHeight ?? (() => undefined)
  const rowHeight = (row: Element) => {
    const blocks = blocksOf(row, blockHeight)
    if (blocks.length === 0) return options.rowHeight?.(row) ?? 40
    return blocks.reduce((total, block) => total + (blockHeight(block) ?? 0), 0)
  }
  const chatBox = () => chatBoxOf(label)
  const box = () => {
    const found = chatBox()
    if (!found) throw new Error('No transcript scrolls')
    return found
  }
  const rows = () => Array.from(chatBox()?.transcript.children ?? [])
  const sum = (list: readonly Element[]) =>
    list.reduce((total, element) => total + rowHeight(element), 0)
  const content = () => sum(rows())
  const below = (element: Element) => sum(rows().slice(rows().indexOf(element)))
  let position = 0
  let owner: Element | null = null
  const own = (element: Element) => {
    if (element !== chatBox()?.scroller) return false
    if (owner !== element) [owner, position] = [element, 0]
    return true
  }
  const saved = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop')
  if (!saved?.get || !saved.set) throw new Error('happy-dom has no scrollTop')
  const { get, set } = saved
  Object.defineProperty(Element.prototype, 'scrollTop', {
    configurable: true,
    get(this: Element) {
      return own(this) ? position : (get.call(this) as number)
    },
    set(this: Element, value: number) {
      if (!own(this)) return set.call(this, value)
      position = Math.min(0, Math.max(height - content(), value))
    },
  })
  onTestFinished(() => {
    Object.defineProperty(Element.prototype, 'scrollTop', saved)
  })
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      const shown = chatBox()
      if (this === shown?.scroller) {
        return DOMRect.fromRect({ y: top, height })
      }
      const rowOwn =
        this === shown?.transcript
          ? rows()[0]
          : rows().find((element) => element.contains(this))
      // Any other part of the page, such as the tab row, gets an empty box,
      // as a browser gives each element one.
      if (!shown || !rowOwn) return new DOMRect()
      // A new box starts at the bottom, also before its first scroll.
      own(shown.scroller)
      const y = top + height - position - below(rowOwn)
      const width = options.width?.() ?? 0
      if (this === shown.transcript) {
        return DOMRect.fromRect({ y, width, height: content() })
      }
      return (
        blockBox(this, rowOwn, y, blockHeight, options.innerBox, width) ??
        DOMRect.fromRect({ y, height: rowHeight(rowOwn) })
      )
    },
  )
  const { checkVisibility } = Element.prototype
  vi.spyOn(Element.prototype, 'checkVisibility').mockImplementation(function (
    this: Element,
    visibility?: CheckVisibilityOptions,
  ) {
    return !inClosedFold(this) && checkVisibility.call(this, visibility)
  })
  /** The lines of the text of `range`, one box for each line. */
  const textLines = (range: Range): DOMRect[] => {
    const element = range.startContainer.parentElement
    const row = rows().find((each) => element && each.contains(element))
    if (!element || !row || blocksOf(row, blockHeight).length === 0) return []
    const box = element.getBoundingClientRect()
    if (box.width === 0 && box.height === 0) return []
    const perLine = options.charactersPerLine?.()
    if (!perLine) return [box]
    const first = Math.floor(range.startOffset / perLine)
    const last = Math.floor((range.endOffset - 1) / perLine)
    return Array.from({ length: last - first + 1 }, (_, line) =>
      DOMRect.fromRect({ y: box.top + (first + line) * 20, height: 20 }),
    )
  }
  vi.spyOn(Range.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Range) {
      const lines = textLines(this)
      const [first, last] = [lines.at(0), lines.at(-1)]
      if (!first || !last) return new DOMRect()
      return DOMRect.fromRect({ y: first.top, height: last.bottom - first.top })
    },
  )
  vi.spyOn(Range.prototype, 'getClientRects').mockImplementation(function (
    this: Range,
  ) {
    return textLines(this) as unknown as DOMRectList
  })
  const rowOf = (text: string) => {
    const shown = byText(text)
    const found = rows().find((element) => element.contains(shown))
    if (!found) throw new Error(`No row shows "${text}"`)
    return found
  }
  // A scroll event can set the state of the chat, such as its button to the
  // bottom, so it comes inside act.
  const scroll = () =>
    act(() => {
      box().scroller.dispatchEvent(new Event('scroll'))
    })
  return {
    rowOf,
    scrollTop: () => box().scroller.scrollTop,
    topOf: (element: Element) => element.getBoundingClientRect().top,
    /** Scrolls as the reader does, so that the row shows at this top. */
    read(element: Element, at: number) {
      box().scroller.scrollTop += element.getBoundingClientRect().top - at
      scroll()
    },
    /**
     * Scrolls by `distance` as the reader does, such as with a turn of the
     * wheel. A negative distance reads higher up.
     */
    scrollBy(distance: number) {
      box().scroller.scrollTop += distance
      scroll()
    },
    /** Scrolls to the bottom, as the reader does. */
    readTheEnd() {
      box().scroller.scrollTop = 0
      scroll()
    },
    /**
     * A browser keeps the old distance from the bottom while it fits the
     * new range. Otherwise the chat moves to its top, and a scroll event
     * can report that move before the observer of sizes hears of it.
     */
    layoutAgain() {
      const before = position
      box().scroller.scrollTop = position
      if (position !== before) scroll()
    },
  }
}
