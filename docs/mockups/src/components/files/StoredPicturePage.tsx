import type { ReactNode } from 'react'
import { ChevronLeft, File } from 'lucide-react'
import { ScreenLink } from '../common/ScreenLink'
import type { BackLink } from '../layout/Page'
import page from './FilePage.module.css'
import styles from '../../../../../src/ui/components/files/StoredPicturePage.module.css'

/**
 * The stored picture of a chat picture on its own page over the whole phone
 * screen, which a press on the picture or on the chip of an attached image
 * opens while the cloud computer does not run. The header has the way back
 * to the chat and names the file. The picture shows over its zoom bar, as
 * on the file page of a phone. A desktop shows the same copy in the window
 * of an expanded picture.
 */
export function StoredPicturePage(props: {
  /** The name of the picture file. */
  title: string
  /** The way back to the chat under the page. */
  back: BackLink
  /** The picture, with its zoom bar. */
  children: ReactNode
}) {
  return (
    <section aria-label={props.title} className={styles.page}>
      <div className={page.header}>
        <div className={page.start}>
          <ScreenLink className={page.back} to={props.back.to}>
            <ChevronLeft aria-hidden size={15} />
            <span className={page.backLabel}>{props.back.label}</span>
          </ScreenLink>
          <span className={page.chip}>
            <File aria-hidden className={page.icon} size={13} />
            <span className={page.name}>{props.title}</span>
          </span>
        </div>
      </div>
      <div className={page.body}>{props.children}</div>
    </section>
  )
}
