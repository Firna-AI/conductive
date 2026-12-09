import { useRef } from 'react'
import {
  ArrowDownFromLine,
  ArrowUpFromLine,
  UnfoldVertical,
  type LucideIcon,
} from 'lucide-react'
import { IconButton } from '../ui/actions'
import { classes } from '../ui/classes'
import styles from '../code/code.module.css'
import type { ViewRow } from './diff-rows'
import { gapStep, type GapButton } from './shown-lines'

const gapIcons: Readonly<Record<GapButton, LucideIcon>> = {
  down: ArrowDownFromLine,
  up: ArrowUpFromLine,
  all: UnfoldVertical,
}

/** The spoken name of a gap button, with `hidden` lines left in its gap. */
function gapLabel(button: GapButton, hidden: number): string {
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
 * The row of a gap of hidden lines: its buttons in the line-number and
 * sign columns, then the `@@` text of the hunk under it, so the text lines
 * up with the code. Select all and a copy leave the row out, as they leave
 * out the line numbers. A press gives the row, so the view can keep its
 * place on the screen.
 */
export function GapRow(props: {
  row: Extract<ViewRow, { kind: 'gap' }>
  onShow: (gap: number, button: GapButton, row: HTMLElement | null) => void
}) {
  const { row, onShow } = props
  const element = useRef<HTMLDivElement>(null)
  return (
    <div className={classes(styles.hunk, styles.gap)} ref={element}>
      <span className={styles.gapButtons}>
        {row.buttons.map((button, index) => (
          <IconButton
            icon={gapIcons[button]}
            // By place, so a pressed first button that changes to Show all
            // keeps the focus.
            key={index}
            label={gapLabel(button, row.hidden)}
            onPress={() => onShow(row.gap, button, element.current)}
          />
        ))}
      </span>
      <span className={styles.gapText}>{row.text}</span>
    </div>
  )
}
