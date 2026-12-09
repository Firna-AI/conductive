import {
  buttonsOf,
  type GapButton,
} from '../../ui/components/files/diffLinesCopy'
import type { DiffGaps, Gap } from './diff-gaps'
import type { DiffRow } from './parse-patch'
import { hiddenIn, type GapShown } from './shown-lines'

/**
 * A row that the diff view draws, with a key that stays while lines show
 * around it: a row of the patch, by its index in the patch rows, a shown
 * unchanged line from the new text, or the row of a gap with its buttons.
 * The row of a gap keeps the `@@` text of the hunk under it. The gap
 * below the last hunk has a row without text.
 */
export type ViewRow =
  | { kind: 'patch'; key: string; index: number }
  | {
      kind: 'shown'
      key: string
      text: string
      oldLine: number
      newLine: number
    }
  | {
      kind: 'gap'
      key: string
      gap: number
      text: string
      hidden: number
      buttons: readonly GapButton[]
    }

/** Unchanged lines of a gap, from `from` lines into the gap. */
function shownRows(
  gap: Gap,
  from: number,
  count: number,
  lines: readonly string[],
): ViewRow[] {
  return Array.from({ length: count }, (_, offset) => {
    const newLine = gap.new + from + offset
    return {
      kind: 'shown',
      key: `n${newLine}`,
      text: lines[newLine - 1] ?? '',
      oldLine: gap.old + from + offset,
      newLine,
    }
  })
}

/**
 * The rows of a gap: its down lines, its row while lines hide, and its up
 * lines. `hunk` is the index of the `@@` row under the gap, or null below
 * the last hunk. A hunk at the first line of the file keeps its `@@` row
 * with no buttons, as Git shows it.
 */
function gapRows(
  index: number,
  gap: Gap,
  shown: GapShown,
  lines: readonly string[],
  hunk: { index: number; text: string } | null,
): ViewRow[] {
  const hidden = hiddenIn(gap, shown)
  const row: ViewRow[] = []
  if (hidden > 0) {
    row.push({
      kind: 'gap',
      key: `g${index}`,
      gap: index,
      text: hunk?.text ?? '',
      hidden,
      buttons: buttonsOf(gap.edge, hidden),
    })
  } else if (hunk && gap.size === 0 && gap.edge === 'top') {
    row.push({ kind: 'patch', key: `r${hunk.index}`, index: hunk.index })
  }
  return [
    ...shownRows(gap, 0, shown.down, lines),
    ...row,
    ...shownRows(gap, gap.size - shown.up, shown.up, lines),
  ]
}

/**
 * The rows of the diff view. Without gaps they are the rows of the patch.
 * With gaps, each gap shows the lines of `shown`, by the index of the gap,
 * and its row keeps the buttons until the whole gap shows.
 */
export function viewRows(
  rows: readonly DiffRow[],
  gaps: DiffGaps | null,
  shown: readonly GapShown[],
): ViewRow[] {
  const patchRow = (index: number): ViewRow => ({
    kind: 'patch',
    key: `r${index}`,
    index,
  })
  if (!gaps) return rows.map((_, index) => patchRow(index))
  const none = { down: 0, up: 0 }
  const result: ViewRow[] = []
  let hunks = 0
  const addGap = (hunk: { index: number; text: string } | null) => {
    const gap = gaps.gaps[hunks]
    if (gap) {
      result.push(
        ...gapRows(hunks, gap, shown[hunks] ?? none, gaps.lines, hunk),
      )
    }
    hunks += 1
  }
  rows.forEach((row, index) => {
    if (row.kind === 'hunk') addGap({ index, text: row.text })
    else result.push(patchRow(index))
  })
  addGap(null)
  return result
}
