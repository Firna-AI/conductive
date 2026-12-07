import { Spinner } from '@firna/ui/spinner'
import { Info } from 'lucide-react'
import {
  checkingText,
  omittedText,
  type OmittedList,
  type UpdatingList,
} from './listNoticeCopy'
import styles from './ListNotice.module.css'

/**
 * The notice of a file list that leaves out entries: a row at the top of
 * All files, or under the summary of Changes. It says how many entries the
 * list does not show, and where the member finds them. It does not scroll
 * with the rows, so it stays in view. The notice of a list that is not the
 * latest one keeps its own row under the lists.
 */
export function ListNotice(props: { list: OmittedList; count: number }) {
  return (
    <p className={styles.notice} role="note">
      <Info aria-hidden className={styles.icon} size={14} />
      <span className={styles.text}>
        {omittedText(props.list, props.count)}
      </span>
    </p>
  )
}

/**
 * The row above a saved file list while a newer list can come: the cloud
 * computer starts, or it has not sent its first full lists since it
 * connected. It has the quiet style of `ListNotice`, with a spinner in
 * place of the icon, because nothing failed. It stands above every other
 * part of the list, such as the summary of Changes, because the newer list
 * can change them all. A screen reader hears its words as a status, and
 * not the spinner. The row is a `div`, because the spinner draws a block
 * element, which a paragraph cannot hold.
 */
export function ListUpdateNotice(props: { list: UpdatingList }) {
  return (
    <div className={styles.notice} role="status">
      <span aria-hidden className={styles.busy}>
        <Spinner color="var(--ui-muted)" size={12} />
      </span>
      <span className={styles.text}>{checkingText(props.list)}</span>
    </div>
  )
}
