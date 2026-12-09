import { useRef, useState } from 'react'
import {
  ArrowDownFromLine,
  ArrowUpFromLine,
  UnfoldVertical,
  type LucideIcon,
} from 'lucide-react'
import {
  gapLabel,
  type GapButton,
} from '../../ui/components/files/diffLinesCopy'
import { IconButton } from '../ui/actions'
import { classes } from '../ui/classes'
import styles from '../code/code.module.css'
import type { ViewRow } from './diff-rows'

const gapIcons: Readonly<Record<GapButton, LucideIcon>> = {
  down: ArrowDownFromLine,
  up: ArrowUpFromLine,
  all: UnfoldVertical,
}

/**
 * The row of a gap of hidden lines: its buttons in the line-number and
 * sign columns, then the `@@` text of the hunk under it, so the text lines
 * up with the code. Select all and a copy leave the row out, as they leave
 * out the line numbers. A press gives the row, so the view can keep its
 * place on the screen.
 *
 * Each button has the key of its kind, and Show all takes the key of the
 * button that the reader pressed last. So a pressed down or up button that
 * turns into Show all stays the same button, with the focus. A press that
 * shows the whole gap removes the row, and the view gives the focus to the
 * first line that the press showed.
 */
export function GapRow(props: {
  row: Extract<ViewRow, { kind: 'gap' }>
  onShow: (gap: number, button: GapButton, row: HTMLElement | null) => void
}) {
  const { row, onShow } = props
  const element = useRef<HTMLDivElement>(null)
  const [pressed, setPressed] = useState<GapButton>('all')
  return (
    <div className={classes(styles.hunk, styles.gap)} ref={element}>
      <span className={styles.gapButtons}>
        {row.buttons.map((button) => (
          <IconButton
            icon={gapIcons[button]}
            key={button === 'all' ? pressed : button}
            label={gapLabel(button, row.hidden)}
            onPress={() => {
              setPressed(button)
              onShow(row.gap, button, element.current)
            }}
          />
        ))}
      </span>
      <span className={styles.gapText}>{row.text}</span>
    </div>
  )
}
