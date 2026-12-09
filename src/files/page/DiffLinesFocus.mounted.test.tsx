// @vitest-environment happy-dom

import { act } from 'react'
import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import { accessibleName } from '../../test-support/dom-queries'
import { KeptScroll, scrollTabKey } from '../ui/kept-scroll'
import { layOut } from '../ui/scroll-test-kit'
import {
  diffPage,
  diffPath,
  gapButtonsOf,
  gapDiff,
  line,
  openDiffs,
} from './diff-lines-test-kit'

// The place on the screen and the keyboard focus after a press on a gap
// button of a diff tab.

const changed = gapDiff()

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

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

/** The px of each row of the diff, and of the scroll box of the diff. */
const rowHeight = 20
const boxHeight = 100

/**
 * The diff page of a desktop tab whose kept offset, 300 px, the box cannot
 * reach yet: its 10 rows give it 100 px to scroll. Each row is 20 px high
 * under the top of the box, and the scroll range follows the rows.
 */
async function openWaitingTab() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      const pre = this.parentElement
      const box = this.closest('[role="region"]')
      const index = pre ? [...pre.children].indexOf(this) : 0
      const top = index * rowHeight - (box?.scrollTop ?? 0)
      return DOMRect.fromRect({ x: 0, y: top, width: 600, height: rowHeight })
    },
  )
  const layout = layOut((box) => {
    const rows = box.querySelector('pre')?.children.length ?? 0
    return Math.max(0, rows * rowHeight - boxHeight)
  })
  const opened = await openDiffs([changed])
  const tab = scrollTabKey({ kind: 'diff', path: diffPath })
  opened.files.scrollPlaces.set(tab, { top: 300, left: 0 }, 'diff')
  await opened.show(
    <KeptScroll.Provider value={{ places: opened.files.scrollPlaces, tab }}>
      {diffPage(opened.files)}
    </KeptScroll.Provider>,
  )
  const box = opened.view.container.querySelector('[role="region"]')
  if (!(box instanceof HTMLElement)) throw new Error('No scroll box.')
  const kept = () => opened.files.scrollPlaces.get(tab, 'diff')
  return { ...opened, layout, box, kept }
}

it('keeps the pressed row in its place, and keeps the new offset, after a click on down, up, or Show all while the box waits', async () => {
  const found: Record<string, unknown> = {}
  // The middle gap hides 23 lines: down, then up. The bottom gap hides 9.
  for (const [name, index] of [
    ['down', 1],
    ['up', 2],
    ['all', 3],
  ] as const) {
    const { view, layout, box, kept } = await openWaitingTab()
    const middle = () =>
      [...box.querySelectorAll('pre > div')].find((row) =>
        row.textContent?.includes('@@ -50,2 +50,3 @@'),
      )
    const before = middle()?.getBoundingClientRect().top
    const offset = box.scrollTop
    // A click alone, as a screen reader sends it, with no pointer or key.
    act(() => gapButtonsOf(view.container)[index]?.click())
    await layout.resize()
    // A browser sends a scroll event when the offset changes.
    if (box.scrollTop !== offset) box.dispatchEvent(new Event('scroll'))
    found[name] = {
      moved: (middle()?.getBoundingClientRect().top ?? NaN) - (before ?? NaN),
      kept: kept(),
    }
    view.unmount()
  }
  expect(found).toEqual({
    // Down shows 20 lines over the row, so the box scrolls 400 px down.
    down: { moved: 0, kept: { top: 500, left: 0 } },
    // Up shows its lines under the row, so the box keeps its place.
    up: { moved: 0, kept: { top: 100, left: 0 } },
    // Show all removes the pressed row and shows its lines under the
    // middle row, so the box keeps its place.
    all: { moved: 0, kept: { top: 100, left: 0 } },
  })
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
