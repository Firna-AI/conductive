// @vitest-environment happy-dom

import { act, type ReactNode } from 'react'
import { expect, it, vi } from 'vitest'
import type { DiffResponse } from '../../shared/generated/DiffResponse'
import { filePaths } from '../../shared/files'
import { FakeApiServer } from '../../test-support/fake-api'
import { accessibleName } from '../../test-support/dom-queries'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { testNavigation } from '../files-test-kit'
import type { WorkspaceFiles } from '../model/files-store'
import type { FilesLayout } from '../navigation'
import { KeptScroll, scrollTabKey } from '../ui/kept-scroll'
import {
  heldFetch,
  mountRoot,
  press,
  shownRows,
  startedFiles,
} from '../mount-test-kit'
import { DiffPage } from './DiffPage'

// The hidden lines of a diff tab: the gap buttons, Expand all and
// Collapse, and the shown lines that a tab keeps.

const org = FAKE_IDS.org
const id = FAKE_IDS.workspace
const path = 'src/values.ts'

const line = (n: number) => `const v${n} = ${n}`
const text = (lines: readonly string[]) => lines.map((l) => `${l}\n`).join('')
const oldLines = Array.from({ length: 60 }, (_, index) => line(index + 1))
const newLines = [
  ...oldLines.slice(0, 24),
  'const v25 = 250',
  ...oldLines.slice(25, 50),
  'const extra = 0',
  ...oldLines.slice(50),
]

// One line of context: 23 lines hide above the first hunk, 23 between
// the hunks, and 9 below the last hunk.
const changed: DiffResponse = {
  path,
  baseBranch: 'main',
  oldContent: text(oldLines),
  newContent: text(newLines),
  binary: false,
  patch: [
    `diff --git a/${path} b/${path}`,
    `--- a/${path}`,
    `+++ b/${path}`,
    '@@ -24,3 +24,3 @@',
    ` ${line(24)}`,
    `-${line(25)}`,
    '+const v25 = 250',
    ` ${line(26)}`,
    '@@ -50,2 +50,3 @@',
    ` ${line(50)}`,
    '+const extra = 0',
    ` ${line(51)}`,
    '',
  ].join('\n'),
}

/** The names of the buttons that show hidden lines, in order. */
function gapButtons(container: HTMLElement): string[] {
  return [...container.querySelectorAll('pre button')].map(accessibleName)
}

/** The button of the page header with the name, or null. */
function headerButton(container: HTMLElement, name: string) {
  return (
    [...container.querySelectorAll('button')].find(
      (button) => !button.closest('pre') && accessibleName(button) === name,
    ) ?? null
  )
}

async function openDiffs(diffs: readonly DiffResponse[]) {
  const server = new FakeApiServer()
  for (const diff of diffs) {
    server.json('GET', filePaths.diff(org, id, diff.path), diff)
  }
  const held = heldFetch(server)
  const files = await startedFiles(server, held)
  const view = mountRoot()
  const show = async (node: ReactNode) => {
    view.render(node)
    await act(async () => {
      await held.release()
    })
  }
  return { files, view, show }
}

function page(
  files: WorkspaceFiles,
  options: {
    path?: string
    layout?: FilesLayout
    placeholder?: ReactNode
  } = {},
) {
  const shown = options.path ?? path
  return (
    <DiffPage
      files={files}
      keepShown
      key={shown}
      layout={options.layout ?? 'desktop'}
      navigation={testNavigation()}
      placeholder={options.placeholder}
      tab={{ kind: 'diff', path: shown }}
    />
  )
}

it('shows the hidden lines of a gap, 20 at each press, with both line numbers and colours', async () => {
  const { files, view, show } = await openDiffs([changed])
  await show(page(files))
  expect(gapButtons(view.container)).toEqual([
    'Show 20 more lines up',
    'Show 20 more lines down',
    'Show 20 more lines up',
    'Show all 9 lines',
  ])
  press(view.container, 'button', 'Show all 9 lines')
  press(view.container, 'button', 'Show 20 more lines down')
  const rows = shownRows(view.container)
  expect(rows.slice(5, 8)).toEqual([
    ['27', '27', ' ', line(27)],
    ['28', '28', ' ', line(28)],
    ['29', '29', ' ', line(29)],
  ])
  expect(rows.slice(-2)).toEqual([
    ['59', '60', ' ', line(59)],
    ['60', '61', ' ', line(60)],
  ])
  // The row of the middle gap keeps its `@@` text, with 3 lines left.
  expect(rows[25]).toEqual(['', '@@ -50,2 +50,3 @@'])
  expect(gapButtons(view.container)).toEqual([
    'Show 20 more lines up',
    'Show all 3 lines',
  ])
  const cell = view.container.querySelectorAll('pre > div')[5].lastElementChild
  expect([...(cell?.children ?? [])].map((token) => token.textContent)).toEqual(
    ['const', ' v27 = ', '27'],
  )
})

it('shows every line with Expand all, and the hunks again with Collapse', async () => {
  const visible: Record<string, string | null> = {}
  for (const layout of ['desktop', 'phone'] as const) {
    const { files, view, show } = await openDiffs([changed])
    await show(page(files, { layout }))
    const hunks = shownRows(view.container)
    visible[layout] =
      headerButton(view.container, 'Expand all')?.textContent ?? null
    press(view.container, 'button', 'Expand all')
    const all = shownRows(view.container)
    // 61 new lines and 1 removed line, with no `@@` row and no button.
    expect(all).toHaveLength(62)
    expect(all[0]).toEqual(['1', '1', ' ', line(1)])
    expect(gapButtons(view.container)).toEqual([])
    press(view.container, 'button', 'Collapse')
    expect(shownRows(view.container)).toEqual(hunks)
    expect(headerButton(view.container, 'Expand all')).not.toBeNull()
    view.unmount()
  }
  // A phone shows the icon alone, with the same spoken name.
  expect(visible).toEqual({ desktop: 'Expand all', phone: '' })
})

it('gives an added file and a diff without hidden lines no buttons and no Expand all', async () => {
  const added: DiffResponse = {
    path: 'src/new.ts',
    baseBranch: 'main',
    oldContent: null,
    newContent: 'const a = 1\n',
    binary: false,
    patch: `diff --git a/src/new.ts b/src/new.ts\nnew file mode 100644\n--- /dev/null\n+++ b/src/new.ts\n@@ -0,0 +1 @@\n+const a = 1\n`,
  }
  const whole: DiffResponse = {
    path: 'src/one.ts',
    baseBranch: 'main',
    oldContent: 'const a = 1\n',
    newContent: 'const a = 2\n',
    binary: false,
    patch: `diff --git a/src/one.ts b/src/one.ts\n--- a/src/one.ts\n+++ b/src/one.ts\n@@ -1 +1 @@\n-const a = 1\n+const a = 2\n`,
  }
  const { files, view, show } = await openDiffs([added, whole])
  const found: Record<string, unknown> = {}
  for (const diff of [added, whole]) {
    await show(page(files, { path: diff.path }))
    found[diff.path] = {
      rows: shownRows(view.container).length,
      buttons: gapButtons(view.container),
      expand: headerButton(view.container, 'Expand all'),
    }
  }
  expect(found).toEqual({
    'src/new.ts': { rows: 2, buttons: [], expand: null },
    'src/one.ts': { rows: 3, buttons: [], expand: null },
  })
})

it('keeps the shown lines of a desktop tab while another tab shows', async () => {
  const other: DiffResponse = { ...changed, path: 'src/other.ts' }
  const { files, view, show } = await openDiffs([changed, other])
  const tab = (shown: string) => (
    <KeptScroll.Provider
      value={{
        places: files.scrollPlaces,
        tab: scrollTabKey({ kind: 'diff', path: shown }),
      }}
    >
      {page(files, { path: shown })}
    </KeptScroll.Provider>
  )
  await show(tab(path))
  press(view.container, 'button', 'Show all 9 lines')
  await show(tab(other.path))
  expect(gapButtons(view.container)).toHaveLength(4)
  await show(tab(path))
  expect(gapButtons(view.container)).toEqual([
    'Show 20 more lines up',
    'Show 20 more lines down',
    'Show 20 more lines up',
  ])
})

it('keeps the pressed row in its place on the screen after a press on down or up', async () => {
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
  const { files, view, show } = await openDiffs([changed])
  await show(page(files))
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
})

it('has no Expand all while the page waits for its sandbox', async () => {
  const { files, view, show } = await openDiffs([changed])
  await show(page(files))
  expect(headerButton(view.container, 'Expand all')).not.toBeNull()
  await show(page(files, { placeholder: <p>Starting</p> }))
  expect(headerButton(view.container, 'Expand all')).toBeNull()
})
