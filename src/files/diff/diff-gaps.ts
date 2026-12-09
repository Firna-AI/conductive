import type { GapEdge } from '../../ui/components/files/diffLinesCopy'
import {
  changesEntry,
  hunkRange,
  textLines,
  type DiffRow,
  type HunkRange,
} from './parse-patch'

/**
 * A run of unchanged lines that the patch leaves out. The gap above the
 * first hunk is at the top edge, and the gap below the last hunk is at the
 * bottom edge. A gap can hold no lines.
 */
export interface Gap {
  /** The old line number of the first line of the gap. */
  old: number
  /** The new line number of the first line of the gap. */
  new: number
  size: number
  edge: GapEdge
}

/**
 * The gaps of a diff, one above each hunk and one below the last hunk, and
 * the lines of the new text that fill them.
 */
export interface DiffGaps {
  gaps: readonly Gap[]
  lines: readonly string[]
}

/** The texts and the patch of a diff reply. */
export interface DiffTexts {
  patch: string
  binary: boolean
  oldContent: string | null
  newContent: string | null
}

/** The first line of a side of a hunk. A side of no lines starts after its start. */
function firstLine(start: number, length: number): number {
  return length === 0 ? start + 1 : start
}

/** A hunk: its header range and its rows of code. */
interface Hunk {
  range: HunkRange
  rows: Extract<DiffRow, { oldLine: number | null }>[]
}

function hunksOf(rows: readonly DiffRow[]): Hunk[] | null {
  const hunks: Hunk[] = []
  for (const row of rows) {
    if (row.kind === 'hunk') {
      const range = hunkRange(row.text)
      if (!range) return null
      hunks.push({ range, rows: [] })
    } else if (row.kind !== 'note') {
      hunks[hunks.length - 1]?.rows.push(row)
    }
  }
  return hunks
}

/**
 * Rebuilds `text` line by line. `add` takes the next line with its line
 * number, and refuses a line that is not the next line of the text, at
 * the next number. `whole` tells whether every line of the text came, and
 * no more.
 */
function rebuild(text: readonly string[]) {
  let count = 0
  return {
    add(line: string | undefined, number: number | null): boolean {
      if (number !== count + 1 || text[count] !== line) return false
      count += 1
      return true
    },
    whole: () => count === text.length,
  }
}

/**
 * The gaps of a text diff, from its hunk headers and the lines of its
 * texts. An added, deleted, or binary file, a change of type, and a diff
 * without hunks have none. The gaps and the rows of the hunks must
 * rebuild both texts exactly, in order, and each line of a gap must be
 * the same in both texts. Otherwise, such as for texts that changed
 * after the patch, the diff has no gaps, so the view shows only the hunks
 * of Git.
 */
export function diffGaps(
  diff: DiffTexts,
  rows: readonly DiffRow[],
): DiffGaps | null {
  const { oldContent, newContent } = diff
  if (diff.binary || oldContent === null || newContent === null) return null
  if (changesEntry(diff.patch)) return null
  const hunks = hunksOf(rows)
  if (!hunks || hunks.length === 0) return null
  const lines = textLines(newContent)
  const old = rebuild(textLines(oldContent))
  const next = rebuild(lines)
  const gaps: Gap[] = []
  let after = { old: 1, new: 1 }
  // A gap holds the lines of the new text up to `newEnd`, the same in both
  // texts. A gap that would end before it starts holds none, and the next
  // row then breaks the order of the rebuild.
  const addGap = (newEnd: number, edge: Gap['edge']) => {
    const gap = { ...after, size: Math.max(0, newEnd - after.new), edge }
    gaps.push(gap)
    for (let at = 0; at < gap.size; at += 1) {
      const line = lines[gap.new - 1 + at]
      if (!old.add(line, gap.old + at) || !next.add(line, gap.new + at))
        return false
    }
    return true
  }
  for (const [index, hunk] of hunks.entries()) {
    const { oldStart, oldLength, newStart, newLength } = hunk.range
    const oldFirst = firstLine(oldStart, oldLength)
    const newFirst = firstLine(newStart, newLength)
    if (!addGap(newFirst, index === 0 ? 'top' : null)) return null
    for (const row of hunk.rows) {
      if (row.kind !== 'added' && !old.add(row.text, row.oldLine)) return null
      if (row.kind !== 'removed' && !next.add(row.text, row.newLine))
        return null
    }
    after = { old: oldFirst + oldLength, new: newFirst + newLength }
  }
  if (!addGap(lines.length + 1, 'bottom')) return null
  return old.whole() && next.whole() ? { gaps, lines } : null
}
