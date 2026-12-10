// @vitest-environment happy-dom

import { expect, it } from 'vitest'
import type { DiffResponse } from '../../shared/generated/DiffResponse'
import { KeptScroll, scrollTabKey } from '../ui/kept-scroll'
import { press, shownRows } from '../mount-test-kit'
import {
  diffPage,
  diffPath,
  gapButtons,
  gapDiff,
  headerButton,
  line,
  openDiffs,
} from './diff-lines-test-kit'

// The hidden lines of a diff tab: the gap buttons, Expand all and
// Collapse, and the shown lines that a tab keeps. The focus and the
// place on the screen after a press are in `DiffLinesFocus.mounted.test.tsx`.

const changed = gapDiff()

it('shows the hidden lines of a gap, 20 at each press, with both line numbers and colours', async () => {
  const { files, view, show } = await openDiffs([changed])
  await show(diffPage(files))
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
    await show(diffPage(files, { layout }))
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
    await show(diffPage(files, { path: diff.path }))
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
      {diffPage(files, { path: shown })}
    </KeptScroll.Provider>
  )
  await show(tab(diffPath))
  press(view.container, 'button', 'Show all 9 lines')
  await show(tab(other.path))
  expect(gapButtons(view.container)).toHaveLength(4)
  await show(tab(diffPath))
  expect(gapButtons(view.container)).toEqual([
    'Show 20 more lines up',
    'Show 20 more lines down',
    'Show 20 more lines up',
  ])
})

it('keeps Expand all and Collapse while the page keeps its diff beside the state of its sandbox', async () => {
  const { files, view, show } = await openDiffs([changed])
  await show(diffPage(files))
  press(view.container, 'button', 'Expand all')
  await show(diffPage(files, { placeholder: <p>Starting</p> }))
  expect(headerButton(view.container, 'Collapse')).not.toBeNull()
  press(view.container, 'button', 'Collapse')
  expect(headerButton(view.container, 'Expand all')).not.toBeNull()
  expect(gapButtons(view.container)).toContain('Show all 9 lines')
})

it('has no Expand all while the state of its sandbox takes the place of the diff', async () => {
  const { files, view, show } = await openDiffs([changed])
  await show(diffPage(files, { placeholder: <p>Starting</p> }))
  expect(view.container.textContent).toContain('Starting')
  expect(headerButton(view.container, 'Expand all')).toBeNull()
})
