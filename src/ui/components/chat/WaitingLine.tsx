import type { ReactNode } from 'react'
import { Bell } from 'lucide-react'
import { waitingWords } from './wakeCopy'
import styles from './StopLine.module.css'

/**
 * The line of a watch of this session that waits for a turn of another
 * session to end: the bell icon, "Waiting for a turn in", and the chip of
 * the watched session. The chip names the workspace of that session too.
 * The chat shows one line for each watch that waits, below its last item.
 * The line is live state, not history, so it never folds. At the end of
 * the watched turn, `WakeLine` takes its place with a ringing bell, so the
 * two read as one line that changes. It has the same centred, muted style.
 * A narrow chat wraps it into balanced lines, and the chip moves to the
 * next line whole. It takes no fixtures, so the app can use it too.
 */
export function WaitingLine(props: { session: ReactNode }) {
  const words = waitingWords()
  return (
    <p className={styles.line}>
      <Bell aria-hidden className={styles.icon} size={13} />
      <span>
        {words.lead} {props.session}
      </span>
    </p>
  )
}
