import type { DiffGaps, Gap } from './diff-gaps'

/** The lines that each press on a gap button shows. */
export const gapStep = 20

/** A button of a gap: 20 more lines down, 20 more lines up, or all. */
export type GapButton = 'down' | 'up' | 'all'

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
 * The shown lines of one gap, with the new line numbers of the first and
 * the last line of the gap when they showed. Down lines belong to the
 * first line, and up lines to the last, so a new diff keeps them only in
 * a gap that still starts or ends there.
 */
interface ShownGap extends GapShown {
  first: number
  last: number
}

/**
 * The shown lines of a diff tab: every line, after Expand all, or the
 * shown lines of some gaps. A new diff keeps every line shown after
 * Expand all.
 */
export type ShownLines =
  { kind: 'all' } | { kind: 'gaps'; gaps: readonly ShownGap[] }

/** The hunks of Git, with no hidden line shown. */
export const hunksOnly: ShownLines = { kind: 'gaps', gaps: [] }

/** The shown lines after Expand all. */
export const allLines: ShownLines = { kind: 'all' }

const lastOf = (gap: Gap) => gap.new + gap.size - 1

/**
 * The shown lines of each gap of `gaps`, by its index. Lines that no
 * longer fit a gap, such as after a new diff, do not show.
 */
export function shownOf(shown: ShownLines, gaps: DiffGaps): GapShown[] {
  return gaps.gaps.map((gap) => {
    if (shown.kind === 'all') {
      return gap.edge === 'top'
        ? { down: 0, up: gap.size }
        : { down: gap.size, up: 0 }
    }
    const atFirst = shown.gaps.find((kept) => kept.first === gap.new)
    const atLast = shown.gaps.find((kept) => kept.last === lastOf(gap))
    const down = gap.edge === 'top' ? 0 : Math.min(atFirst?.down ?? 0, gap.size)
    const up =
      gap.edge === 'bottom' ? 0 : Math.min(atLast?.up ?? 0, gap.size - down)
    return { down, up }
  })
}

/** The lines of a gap that still hide. */
export function hiddenIn(gap: Gap, shown: GapShown): number {
  return gap.size - shown.down - shown.up
}

/**
 * The buttons of a gap: one Show all for 20 hidden lines or fewer, only up
 * at the top edge, only down at the bottom edge, and down then up between
 * two hunks.
 */
export function buttonsOf(gap: Gap, hidden: number): readonly GapButton[] {
  if (hidden <= 0) return []
  if (hidden <= gapStep) return ['all']
  if (gap.edge === 'top') return ['up']
  if (gap.edge === 'bottom') return ['down']
  return ['down', 'up']
}

/** The shown lines of each gap, as a diff tab keeps them. */
function keep(gaps: DiffGaps, shown: readonly GapShown[]): ShownLines {
  const kept = gaps.gaps.flatMap((gap, index): ShownGap[] => {
    const lines = shown[index]
    if (!lines || lines.down + lines.up === 0) return []
    return [{ first: gap.new, last: lastOf(gap), ...lines }]
  })
  return { kind: 'gaps', gaps: kept }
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
 * The shown lines to keep for a diff tab after a new diff: those that fit
 * its gaps. Every line after Expand all stays so.
 */
export function keptFor(shown: ShownLines, gaps: DiffGaps): ShownLines {
  return shown.kind === 'all' ? shown : keep(gaps, shownOf(shown, gaps))
}
