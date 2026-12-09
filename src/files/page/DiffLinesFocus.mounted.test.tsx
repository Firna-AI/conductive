// @vitest-environment happy-dom

import { act } from 'react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { accessibleName } from '../../test-support/dom-queries'
import { press } from '../mount-test-kit'
import {
  diffPage,
  gapButtonsOf,
  gapDiff,
  line,
  openDiffs,
} from './diff-lines-test-kit'

// The place on the screen and the keyboard focus after a press on a gap
// button of a diff tab.

const changed = gapDiff()

/**
 * The diff page of `changed`, in a container inside the document, so its
 * buttons and lines can take the focus.
 */
async function openPage() {
  const opened = await openDiffs([changed])
  document.body.append(opened.view.container)
  onTestFinished(() => opened.view.container.remove())
  await opened.show(diffPage(opened.files))
  return opened.view
}

/**
 * Presses the gap button at `index`, in the order of the diff, as a
 * keyboard user does: the button has the focus, and the press clicks it.
 */
function pressFocused(container: HTMLElement, index: number) {
  const button = gapButtonsOf(container)[index]
  if (!button) throw new Error(`No gap button at ${index}.`)
  act(() => {
    button.focus()
    button.click()
  })
}

/** The texts of the cells of the element with the focus. */
function focusedCells(): string[] {
  const focused = document.activeElement
  if (!focused) return []
  return [...focused.children].map((cell) => cell.textContent ?? '')
}

it('keeps the pressed row in its place on the screen after a press on down, up, or Show all', async () => {
  const rowHeight = 20
  // Each row of the diff is 20 px high, under the top of its scroll box.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      const pre = this.parentElement
      const box = this.closest('[role="region"]')
      const index = pre ? [...pre.children].indexOf(this) : 0
      const top = index * rowHeight - (box?.scrollTop ?? 0)
      return DOMRect.fromRect({ x: 0, y: top, width: 600, height: rowHeight })
    },
  )
  const view = await openPage()
  const box = view.container.querySelector('[role="region"]')
  const middle = () => view.container.querySelectorAll('pre > div')[5]
  const before = middle().getBoundingClientRect().top
  press(view.container, 'button', 'Show 20 more lines down')
  const row = view.container.querySelectorAll('pre > div')[25]
  expect({
    scroll: box?.scrollTop,
    top: row.getBoundingClientRect().top,
  }).toEqual({ scroll: 20 * rowHeight, top: before })
  // Up lines show under the top row, so the box keeps its offset.
  press(view.container, 'button', 'Show 20 more lines up')
  expect(box?.scrollTop).toBe(20 * rowHeight)
  // Show all removes the middle row, so no row holds the box.
  pressFocused(view.container, 1)
  expect(box?.scrollTop).toBe(20 * rowHeight)
})

it('keeps the focus on a pressed down or up button that turns into Show all', async () => {
  const focused: Record<string, string | null> = {}
  // The middle gap hides 23 lines: its down button, then its up button.
  for (const [name, index] of [
    ['down', 1],
    ['up', 2],
  ] as const) {
    const view = await openPage()
    pressFocused(view.container, index)
    const active = document.activeElement
    focused[name] = active?.closest('pre') ? accessibleName(active) : null
    view.unmount()
  }
  expect(focused).toEqual({
    down: 'Show all 3 lines',
    up: 'Show all 3 lines',
  })
})

it('gives the focus to the first shown line when Show all removes the row', async () => {
  const view = await openPage()
  // Up shows lines 30 to 49 of the middle gap, so 27 to 29 still hide.
  pressFocused(view.container, 2)
  pressFocused(view.container, 1)
  expect(focusedCells()).toEqual(['27', '27', ' ', line(27)])
})
