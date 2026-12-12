import { CircleAlert } from 'lucide-react'
import styles from './InlineError.module.css'

/**
 * The error of a setting whose save failed, under its control: an alert
 * icon and the text in rose. A screen reader reads it at once, because it
 * is an alert.
 */
export function InlineError(props: { text: string }) {
  return (
    <span className={styles.error} role="alert">
      <CircleAlert aria-hidden className={styles.icon} size={13} />
      <span>{props.text}</span>
    </span>
  )
}
