/**
 * The words and the buttons of the hidden lines of a diff: the buttons of
 * each gap of unchanged lines that the patch leaves out, and the control
 * of the page header. This module imports no fixture, so the app can use
 * it too.
 */

/** The lines that each press on a gap button shows. */
export const gapStep = 20

/** A button of a gap: 20 more lines down, 20 more lines up, or all. */
export type GapButton = 'down' | 'up' | 'all'

/**
 * The place of a gap: above the first hunk at the top edge, below the last
 * hunk at the bottom edge, or between two hunks.
 */
export type GapEdge = 'top' | 'bottom' | null

/** The words of the control in the header of a diff page. */
export const diffLinesCopy = {
  /** Shows every line of the file. */
  expandAll: 'Expand all',
  /** Returns to the hunks of Git, when every line shows. */
  collapse: 'Collapse',
} as const

/** The spoken name of a gap button, with `hidden` lines left in its gap. */
export function gapLabel(button: GapButton, hidden: number): string {
  switch (button) {
    case 'down':
      return `Show ${gapStep} more lines down`
    case 'up':
      return `Show ${gapStep} more lines up`
    case 'all':
      return hidden === 1 ? 'Show 1 more line' : `Show all ${hidden} lines`
  }
}

/**
 * The buttons of a gap with `hidden` lines left: one Show all for 20
 * hidden lines or fewer, only up at the top edge, only down at the bottom
 * edge, and down then up between two hunks.
 */
export function buttonsOf(edge: GapEdge, hidden: number): readonly GapButton[] {
  if (hidden <= 0) return []
  if (hidden <= gapStep) return ['all']
  if (edge === 'top') return ['up']
  if (edge === 'bottom') return ['down']
  return ['down', 'up']
}
