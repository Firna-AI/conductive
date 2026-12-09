import { gapStep, type GapButton } from './diffGaps'

/** The words of the control in the header of a diff page. */
export const diffLinesCopy = {
  /** Shows every line of the file. */
  expandAll: 'Expand all',
  /** Returns to Git's hunks, when every line shows. */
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
