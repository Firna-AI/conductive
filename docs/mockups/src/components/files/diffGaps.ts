import type { DiffHunkStart, DiffLine } from '../../fixtures/fileContents'

/** A hunk of a patch: its first old and new lines, and its lines. */
export type DiffHunk = { start: DiffHunkStart; lines: readonly DiffLine[] }

/**
 * The shown lines of one gap. Gap 0 is above the first hunk, gap `n` is
 * above hunk `n`, and the last gap is below the last hunk. `down` lines
 * show at the top of the gap, under the hunk above it. `up` lines show at
 * the bottom of the gap, over the hunk below it.
 */
export type ShownLines = { gap: number; down?: number; up?: number }

/** The lines that each press on a gap button shows. */
export const gapStep = 20

/** A button of a gap: 20 more lines down, 20 more lines up, or all. */
export type GapButton = 'down' | 'up' | 'all'

type CodeLine = { kind: 'context' | 'added' | 'removed'; text: string }

/**
 * A row of the diff: a line of code with its old and new line numbers, or
 * the row of a gap. The row of a gap keeps the `@@` text of the hunk under
 * it, and the gap below the last hunk has a row without text.
 */
export type DiffRow =
  | { kind: 'line'; line: CodeLine; old: number | null; new: number | null }
  | {
      kind: 'gap'
      /** A stable name of the gap, from the first new line of its hunk. */
      key: string
      text: string
      hidden: number
      buttons: readonly GapButton[]
    }

/** A run of unchanged lines that the patch leaves out. */
type Gap = {
  /** The old and the new line number of the first line of the gap. */
  start: DiffHunkStart
  size: number
  /** The gap above the first hunk only expands up, the last only down. */
  edge: 'top' | 'bottom' | null
}

/** The lines of a text, split at line feeds, without a carriage return. */
function splitLines(text: string): readonly string[] {
  const lines = text.split('\n').map((line) => line.replace(/\r$/, ''))
  return text.endsWith('\n') ? lines.slice(0, -1) : lines
}

/** The old and the new line number of the first line after a hunk. */
function lineAfter(hunk: DiffHunk): DiffHunkStart {
  let old = hunk.start.old
  let next = hunk.start.new
  for (const line of hunk.lines) {
    if (line.kind === 'hunk') continue
    if (line.kind !== 'added') old++
    if (line.kind !== 'removed') next++
  }
  return { old, new: next }
}

/** The gaps of a patch: above each hunk, and below the last hunk. */
function gapsOf(hunks: readonly DiffHunk[], lineCount: number): Gap[] {
  let after: DiffHunkStart = { old: 1, new: 1 }
  const gaps = hunks.map((hunk, index): Gap => {
    const gap: Gap = {
      start: after,
      size: Math.max(0, hunk.start.new - after.new),
      edge: index === 0 ? 'top' : null,
    }
    after = lineAfter(hunk)
    return gap
  })
  const size = Math.max(0, lineCount - after.new + 1)
  return [...gaps, { start: after, size, edge: 'bottom' }]
}

/** The buttons of a gap with `hidden` lines left to show. */
function buttonsOf(gap: Gap, hidden: number): readonly GapButton[] {
  if (hidden === 0) return []
  if (hidden <= gapStep) return ['all']
  if (gap.edge === 'top') return ['up']
  if (gap.edge === 'bottom') return ['down']
  return ['down', 'up']
}

/** Unchanged lines of a gap, from `from` lines into the gap. */
function shownRows(
  gap: Gap,
  from: number,
  count: number,
  lines: readonly string[],
): DiffRow[] {
  return Array.from({ length: count }, (_, offset) => {
    const at = from + offset
    const next = gap.start.new + at
    const text = lines[next - 1] ?? ''
    return {
      kind: 'line',
      line: { kind: 'context', text },
      old: gap.start.old + at,
      new: next,
    }
  })
}

/** The rows of a gap: its shown lines and, while lines hide, its row. */
function gapRows(
  gap: Gap,
  shown: ShownLines | undefined,
  lines: readonly string[],
  row: { key: string; text: string },
): DiffRow[] {
  const down = gap.edge === 'top' ? 0 : Math.min(shown?.down ?? 0, gap.size)
  const left = gap.size - down
  const up = gap.edge === 'bottom' ? 0 : Math.min(shown?.up ?? 0, left)
  const hidden = left - up
  // A hunk at the first line of the file keeps its `@@` row, as Git shows.
  const keepsRow = hidden > 0 || (gap.size === 0 && gap.edge === 'top')
  const buttons = buttonsOf(gap, hidden)
  return [
    ...shownRows(gap, 0, down, lines),
    ...(keepsRow ? [{ kind: 'gap' as const, ...row, hidden, buttons }] : []),
    ...shownRows(gap, gap.size - up, up, lines),
  ]
}

/** The lines of a hunk under its `@@` row, with their line numbers. */
function hunkRows(hunk: DiffHunk): DiffRow[] {
  let old = hunk.start.old
  let next = hunk.start.new
  return hunk.lines.flatMap((line): DiffRow[] => {
    if (line.kind === 'hunk') return []
    return [
      {
        kind: 'line',
        line,
        old: line.kind === 'added' ? null : old++,
        new: line.kind === 'removed' ? null : next++,
      },
    ]
  })
}

function headerOf(hunk: DiffHunk): string {
  return hunk.lines.find((line) => line.kind === 'hunk')?.text ?? ''
}

/**
 * The rows of a diff. Without the whole new text, such as for an added
 * file in the mockups, each hunk keeps its `@@` row and no gap has
 * buttons. With it, each gap shows the lines of `shown`, and its row keeps
 * the buttons until the whole gap shows.
 */
export function diffRows(
  hunks: readonly DiffHunk[],
  newContent?: string,
  shown: readonly ShownLines[] = [],
): DiffRow[] {
  if (newContent === undefined || hunks.length === 0) {
    return hunks.flatMap((hunk) => [
      {
        kind: 'gap' as const,
        key: `before-${hunk.start.new}`,
        text: headerOf(hunk),
        hidden: 0,
        buttons: [],
      },
      ...hunkRows(hunk),
    ])
  }
  const lines = splitLines(newContent)
  const gaps = gapsOf(hunks, lines.length)
  const shownOf = (index: number) => shown.find((gap) => gap.gap === index)
  return [
    ...hunks.flatMap((hunk, index) => [
      ...gapRows(gaps[index], shownOf(index), lines, {
        key: `before-${hunk.start.new}`,
        text: headerOf(hunk),
      }),
      ...hunkRows(hunk),
    ]),
    ...gapRows(gaps[hunks.length], shownOf(hunks.length), lines, {
      key: 'end',
      text: '',
    }),
  ]
}

/** The shown lines of each gap when the whole file shows. */
export function wholeFile(
  hunks: readonly DiffHunk[],
  newContent: string,
): ShownLines[] {
  const gaps = gapsOf(hunks, splitLines(newContent).length)
  return gaps.map((gap, index) =>
    gap.edge === 'top'
      ? { gap: index, up: gap.size }
      : { gap: index, down: gap.size },
  )
}
