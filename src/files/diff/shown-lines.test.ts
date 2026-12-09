import { describe, expect, it } from 'vitest'
import type { GapButton } from '../../ui/components/files/diffLinesCopy'
import type { DiffGaps, Gap } from './diff-gaps'
import { editedGaps, type Edit } from './patch-test-kit'
import {
  allLines,
  hunksOnly,
  keptFor,
  linesControl,
  showMore,
  shownOf,
  type ShownLines,
} from './shown-lines'

/** Gaps of a new text of `lines` lines, with the old lines one ahead. */
function gapsOf(gaps: Gap[], lines = 200): DiffGaps {
  return { gaps, lines: Array.from({ length: lines }, (_, i) => `l${i + 1}`) }
}

// 45 lines above the first hunk, 50 between the hunks, and 30 below.
const three = gapsOf([
  { old: 1, new: 1, size: 45, edge: 'top' },
  { old: 51, new: 52, size: 50, edge: null },
  { old: 110, new: 112, size: 30, edge: 'bottom' },
])

describe('showMore', () => {
  it('shows 20 more lines at each press, then the rest with Show all', () => {
    let shown = hunksOnly
    shown = showMore(three, shownOf(shown, three), 0, 'up')
    shown = showMore(three, shownOf(shown, three), 1, 'down')
    shown = showMore(three, shownOf(shown, three), 1, 'up')
    shown = showMore(three, shownOf(shown, three), 2, 'down')
    expect(shownOf(shown, three)).toEqual([
      { down: 0, up: 20 },
      { down: 20, up: 20 },
      { down: 20, up: 0 },
    ])
    shown = showMore(three, shownOf(shown, three), 1, 'all')
    shown = showMore(three, shownOf(shown, three), 2, 'all')
    shown = showMore(three, shownOf(shown, three), 0, 'up')
    shown = showMore(three, shownOf(shown, three), 0, 'all')
    expect(shownOf(shown, three)).toEqual([
      { down: 0, up: 45 },
      { down: 30, up: 20 },
      { down: 30, up: 0 },
    ])
  })
})

describe('linesControl', () => {
  it('offers Expand all while a line hides, and Collapse when every line shows', () => {
    const one = gapsOf([
      { old: 1, new: 1, size: 0, edge: 'top' },
      { old: 3, new: 3, size: 5, edge: 'bottom' },
    ])
    const empty = gapsOf([
      { old: 1, new: 1, size: 0, edge: 'top' },
      { old: 3, new: 3, size: 0, edge: 'bottom' },
    ])
    const shownOne = showMore(one, shownOf(hunksOnly, one), 1, 'all')
    expect({
      hunks: linesControl(three, shownOf(hunksOnly, three)),
      all: linesControl(three, shownOf(allLines, three)),
      'each gap': linesControl(one, shownOf(shownOne, one)),
      'no hidden line': linesControl(empty, shownOf(hunksOnly, empty)),
    }).toEqual({
      hunks: 'expand',
      all: 'collapse',
      'each gap': 'collapse',
      'no hidden line': null,
    })
  })

  it('shows every line after Expand all, the top gap from below', () => {
    expect(shownOf(allLines, three)).toEqual([
      { down: 0, up: 45 },
      { down: 50, up: 0 },
      { down: 30, up: 0 },
    ])
  })
})

describe('keptFor', () => {
  // Old line 25 changes, and a line follows old line 50. The gaps hold old
  // lines 1 to 23, 27 to 49, and 52 to 60.
  const changed: Edit = { at: 25, remove: 1, add: ['const v25 = 250'] }
  const extra: Edit = { at: 51, remove: 0, add: ['const extra = 0'] }
  const base = editedGaps([changed, extra])
  const edit = (at: number): Edit => ({ at, remove: 1, add: [`edit ${at}`] })

  /** The shown lines after presses on `[gap, button]`, in turn. */
  function pressed(...presses: [number, GapButton][]): ShownLines {
    return presses.reduce(
      (shown, [gap, button]) =>
        showMore(base, shownOf(shown, base), gap, button),
      hunksOnly,
    )
  }

  it('keeps the shown lines of each gap after an edit above them moves their new lines', () => {
    const shown = pressed([0, 'up'], [1, 'down'], [2, 'all'])
    const added = { ...changed, add: [...changed.add, 'const added = 1'] }
    const next = editedGaps([added, extra])
    expect(shownOf(keptFor(shown, next), next)).toEqual([
      { down: 0, up: 20 },
      { down: 20, up: 0 },
      { down: 9, up: 0 },
    ])
  })

  it('keeps the shown lines that still touch the edge of a gap after an edit inside them', () => {
    // Up shows old lines 4 to 23, and down old lines 27 to 46. The edits of
    // old lines 22 and 28 join the first hunk, which now runs from 21 to 29.
    const shown = pressed([0, 'up'], [1, 'down'])
    const next = editedGaps([edit(22), changed, edit(28), extra])
    expect(shownOf(keptFor(shown, next), next)).toEqual([
      // Old lines 4 to 20.
      { down: 0, up: 17 },
      // Old lines 30 to 46.
      { down: 17, up: 0 },
      { down: 0, up: 0 },
    ])
  })

  it('keeps both parts of a fully shown gap that an edit splits, each in its own part', () => {
    const shown = pressed([1, 'down'], [1, 'all'])
    // Old line 38 changes, so the middle gap splits into old lines 27 to 36
    // and 40 to 49. The first part keeps its first line, and holds 10.
    const next = editedGaps([changed, edit(38), extra])
    expect(shownOf(keptFor(shown, next), next)).toEqual([
      { down: 0, up: 0 },
      { down: 10, up: 0 },
      { down: 10, up: 0 },
      { down: 0, up: 0 },
    ])
  })

  it('keeps every line shown after Expand all, through each new diff', () => {
    const kept = keptFor(allLines, base)
    // Old line 25 is back, so old lines 24 to 26, which no gap held, join
    // the top gap.
    const next = editedGaps([extra])
    expect(shownOf(keptFor(kept, next), next)).toEqual([
      { down: 0, up: 49 },
      { down: 9, up: 0 },
    ])
  })
})
