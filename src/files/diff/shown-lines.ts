import {
  gapStep,
  type GapButton,
} from '../../ui/components/files/diffLinesCopy'
import type { DiffGaps, Gap } from './diff-gaps'

/**
 * The shown lines of one gap. `down` lines show at the top of the gap,
 * under the hunk above it. `up` lines show at the bottom of the gap, over
 * the hunk below it.
 */
export interface GapShown {
  down: number
  up: number
}

/**
 * A run of shown lines, from the old line number `from` to `to`, both
 * included. The runner reads the old text at the comparison base, so an
 * edit of an agent changes only the new text, and an old line number names
 * the same line in each new diff.
 */
interface ShownRun {
  from: number
  to: number
}

/**
 * The shown lines of a diff tab: every line, after Expand all, or runs of
 * shown lines by their old line numbers. A new diff keeps every line shown
 * after Expand all.
 */
export type ShownLines =
  { kind: 'all' } | { kind: 'runs'; runs: readonly ShownRun[] }

/** The hunks of Git, with no hidden line shown. */
export const hunksOnly: ShownLines = { kind: 'runs', runs: [] }

/** The shown lines after Expand all. */
export const allLines: ShownLines = { kind: 'all' }

/** The old line number of the last line of a gap. */
const lastOf = (gap: Gap) => gap.old + gap.size - 1

/** The run of `runs` that holds the old line `line`, if any. */
const runAt = (runs: readonly ShownRun[], line: number) =>
  runs.find((run) => run.from <= line && line <= run.to)

/**
 * The shown lines of each gap of `gaps`, by its index. The run that holds
 * the first line of a gap shows as its down lines, and the run that holds
 * its last line as its up lines, each up to the end of the gap. Other
 * lines, such as lines of a gap that a new diff split, do not show.
 */
export function shownOf(shown: ShownLines, gaps: DiffGaps): GapShown[] {
  return gaps.gaps.map((gap) => {
    if (shown.kind === 'all') {
      return gap.edge === 'top'
        ? { down: 0, up: gap.size }
        : { down: gap.size, up: 0 }
    }
    const last = lastOf(gap)
    const top = gap.edge === 'top' ? undefined : runAt(shown.runs, gap.old)
    const bottom = gap.edge === 'bottom' ? undefined : runAt(shown.runs, last)
    const down = top ? Math.min(top.to, last) - gap.old + 1 : 0
    const up = bottom ? Math.min(last - bottom.from + 1, gap.size - down) : 0
    return { down, up }
  })
}

/** The lines of a gap that still hide. */
export function hiddenIn(gap: Gap, shown: GapShown): number {
  return gap.size - shown.down - shown.up
}

/**
 * The new line number of the first line that a press on `button` shows,
 * when the press shows every line that still hides in the gap, so the row
 * of the gap goes. Null when lines still hide after the press.
 */
export function firstLineOfWhole(
  gap: Gap,
  shown: GapShown,
  button: GapButton,
): number | null {
  const hidden = hiddenIn(gap, shown)
  if (hidden <= 0 || (button !== 'all' && hidden > gapStep)) return null
  return gap.new + shown.down
}

/** The shown lines of each gap, as runs of old line numbers. */
function keep(gaps: DiffGaps, shown: readonly GapShown[]): ShownLines {
  const runs = gaps.gaps.flatMap((gap, index): ShownRun[] => {
    const { down = 0, up = 0 } = shown[index] ?? {}
    const last = lastOf(gap)
    return [
      ...(down > 0 ? [{ from: gap.old, to: gap.old + down - 1 }] : []),
      ...(up > 0 ? [{ from: last - up + 1, to: last }] : []),
    ]
  })
  return { kind: 'runs', runs }
}

/** The shown lines after a press on `button` of the gap at `index`. */
export function showMore(
  gaps: DiffGaps,
  shown: readonly GapShown[],
  index: number,
  button: GapButton,
): ShownLines {
  const gap = gaps.gaps[index]
  const lines = shown[index]
  if (!gap || !lines) return keep(gaps, shown)
  const hidden = hiddenIn(gap, lines)
  const step = Math.min(gapStep, hidden)
  const next =
    button === 'down'
      ? { ...lines, down: lines.down + step }
      : button === 'up'
        ? { ...lines, up: lines.up + step }
        : gap.edge === 'top'
          ? { ...lines, up: lines.up + hidden }
          : { ...lines, down: lines.down + hidden }
  return keep(
    gaps,
    shown.map((each, at) => (at === index ? next : each)),
  )
}

/**
 * The control of the header: Expand all while a line hides, Collapse
 * when every line shows, or none when no gap holds a line.
 */
export function linesControl(
  gaps: DiffGaps,
  shown: readonly GapShown[],
): 'expand' | 'collapse' | null {
  if (gaps.gaps.every((gap) => gap.size === 0)) return null
  const hides = gaps.gaps.some(
    (gap, index) => hiddenIn(gap, shown[index] ?? { down: 0, up: 0 }) > 0,
  )
  return hides ? 'expand' : 'collapse'
}

/**
 * The shown lines to keep for a diff tab after a new diff: those of the
 * runs that hold the first or the last old line of a new gap. Every line
 * after Expand all stays so.
 */
export function keptFor(shown: ShownLines, gaps: DiffGaps): ShownLines {
  return shown.kind === 'all' ? shown : keep(gaps, shownOf(shown, gaps))
}
