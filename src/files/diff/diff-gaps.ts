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
  edge: 'top' | 'bottom' | null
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

const bom = /^\uFEFF/

/** A first line of a file with a byte order mark matches without the mark. */
function sameLine(text: string, line: string | undefined): boolean {
  if (line === undefined) return false
  return text === line || text.replace(bom, '') === line.replace(bom, '')
}

/**
 * Whether the rows of a hunk match its header and the texts: its counts of
 * lines, and the text of each line on its side.
 */
function matches(hunk: Hunk, old: readonly string[], next: readonly string[]) {
  let olds = 0
  let news = 0
  for (const row of hunk.rows) {
    if (row.kind !== 'added') {
      olds += 1
      if (row.oldLine === null || !sameLine(row.text, old[row.oldLine - 1]))
        return false
    }
    if (row.kind !== 'removed') {
      news += 1
      if (row.newLine === null || !sameLine(row.text, next[row.newLine - 1]))
        return false
    }
  }
  return olds === hunk.range.oldLength && news === hunk.range.newLength
}

/**
 * The gaps of a text diff, from its hunk headers and the line counts of
 * its texts. An added, deleted, or binary file, a change of type, and a
 * diff without hunks have none. Rows that do not match their header or
 * the texts, such as texts that changed after the patch, give none
 * either, so the view shows only the hunks of Git.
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
  const old = textLines(oldContent)
  const lines = textLines(newContent)
  const gaps: Gap[] = []
  let after = { old: 1, new: 1 }
  const push = (oldEnd: number, newEnd: number, edge: Gap['edge']) => {
    const size = newEnd - after.new
    if (size < 0 || oldEnd - after.old !== size) return false
    gaps.push({ ...after, size, edge })
    return true
  }
  for (const [index, hunk] of hunks.entries()) {
    if (!matches(hunk, old, lines)) return null
    const { oldStart, oldLength, newStart, newLength } = hunk.range
    const oldFirst = firstLine(oldStart, oldLength)
    const newFirst = firstLine(newStart, newLength)
    if (!push(oldFirst, newFirst, index === 0 ? 'top' : null)) return null
    after = { old: oldFirst + oldLength, new: newFirst + newLength }
  }
  if (!push(old.length + 1, lines.length + 1, 'bottom')) return null
  return { gaps, lines }
}
