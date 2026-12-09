import { describe, expect, it } from 'vitest'
import type { DiffGaps, Gap } from './diff-gaps'
import {
  allLines,
  hunksOnly,
  keptFor,
  linesControl,
  showMore,
  shownOf,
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
  it('keeps the shown lines that still start or end their gap after a new diff', () => {
    let shown = showMore(three, shownOf(hunksOnly, three), 0, 'up')
    shown = showMore(three, shownOf(shown, three), 1, 'down')
    shown = showMore(three, shownOf(shown, three), 1, 'up')
    shown = showMore(three, shownOf(shown, three), 2, 'down')
    // The first hunk grows by 40 lines at its end, the middle gap is now
    // 10 lines from line 92 to 101, and the file ends 5 lines earlier.
    const next = gapsOf([
      { old: 1, new: 1, size: 45, edge: 'top' },
      { old: 51, new: 92, size: 10, edge: null },
      { old: 60, new: 102, size: 25, edge: 'bottom' },
    ])
    expect(shownOf(keptFor(shown, next), next)).toEqual([
      // The top gap still ends at line 45.
      { down: 0, up: 20 },
      // The down lines started at line 52, which no gap starts at now.
      // The up lines end the gap at line 101, and the gap holds 10.
      { down: 0, up: 10 },
      // The bottom gap starts at line 102, not 112.
      { down: 0, up: 0 },
    ])
  })

  it('keeps no more down lines than a gap that still starts at their line holds', () => {
    const shown = showMore(three, shownOf(hunksOnly, three), 1, 'down')
    // The middle gap still starts at line 52, but holds 10 lines now.
    const next = gapsOf([
      { old: 1, new: 1, size: 45, edge: 'top' },
      { old: 51, new: 52, size: 10, edge: null },
      { old: 70, new: 72, size: 30, edge: 'bottom' },
    ])
    expect(shownOf(keptFor(shown, next), next)[1]).toEqual({ down: 10, up: 0 })
  })

  it('keeps every line shown after Expand all, through each new diff', () => {
    const kept = keptFor(allLines, three)
    const next = gapsOf([
      { old: 1, new: 1, size: 3, edge: 'top' },
      { old: 9, new: 9, size: 70, edge: 'bottom' },
    ])
    expect(shownOf(keptFor(kept, next), next)).toEqual([
      { down: 0, up: 3 },
      { down: 70, up: 0 },
    ])
  })
})
