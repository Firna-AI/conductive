import { useRef, type KeyboardEvent } from 'react'
import { ChevronLeft } from 'lucide-react'
import { classes } from '../../ui/components/common/classes'
import styles from '../../ui/components/files/StoredPicturePage.module.css'
import { Overlay, useModalLayer } from '../../shell/ui/Overlay'
import { trapTab } from '../../shell/ui/Sheet'
import { FileIcon } from '../panel/file-icons'
import { ZoomablePicture, type ShownPicture } from './ZoomablePicture'
import page from './FilePage.module.css'

/** The words of the way back from the page to the chat. */
const backLabel = 'Chat'

/**
 * The stored picture of a chat picture on its own page over the whole phone
 * screen, as the mockups' `StoredPicturePage` draws it. A press on the
 * picture or on the chip of an attached image opens it while the cloud
 * computer does not run. The header holds Chat, which goes back to the
 * chat, and the name of the file. The picture zooms and moves over its zoom
 * bar, as on the file page, without Expand. Chat and Escape close the page,
 * and the focus goes back to the part that opened it. The page is a modal
 * layer, so Tab stays in it.
 */
export function StoredPicturePage(props: {
  picture: ShownPicture
  close: () => void
}) {
  const layer = useRef<HTMLElement>(null)
  useModalLayer(layer, props.close)
  const { name } = props.picture
  return (
    <Overlay>
      <section
        aria-label={name}
        aria-modal
        className={styles.page}
        onKeyDownCapture={(event: KeyboardEvent<HTMLElement>) => trapTab(event)}
        ref={layer}
        role="dialog"
        tabIndex={-1}
      >
        <div className={page.header}>
          <div className={page.start}>
            <button
              aria-label={`Back to ${backLabel}`}
              className={classes(page.back, styles.backButton)}
              onClick={props.close}
              type="button"
            >
              <ChevronLeft aria-hidden size={15} />
              <span className={page.backLabel}>{backLabel}</span>
            </button>
            <span className={page.chip} title={name}>
              <FileIcon className={page.icon} path={name} size={13} />
              <span className={page.name}>{name}</span>
            </span>
          </div>
        </div>
        <div className={page.body}>
          <ZoomablePicture picture={props.picture} />
        </div>
      </section>
    </Overlay>
  )
}
