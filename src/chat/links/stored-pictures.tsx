import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ExpandedPicture } from '../../files/page/ExpandedPicture'
import type { StoredPictures } from '../../files/page/picture-reads'
import { StoredPicturePage } from '../../files/page/StoredPicturePage'
import type { ShownPicture } from '../../files/page/ZoomablePicture'

/**
 * The stored pictures of the chat of a workspace, which the shell gives in
 * each state of the cloud computer, also in an archived workspace.
 */
export interface ChatStoredPictures {
  /** The reads of the stored pictures of the workspace. */
  reads: StoredPictures
  /**
   * The cloud computer runs. A press on a picture or on the chip of an
   * attached image then opens the file tab. Else it opens the stored
   * picture, with no resume.
   */
  running: boolean
}

/** The stored pictures of the chat, and the view that shows one. */
export interface StoredPictureView extends ChatStoredPictures {
  /**
   * Shows a stored picture in the window of an expanded picture, or on its
   * own page on a phone, with no resume.
   */
  show: (picture: ShownPicture) => void
}

const StoredPicturesContext = createContext<StoredPictureView | null>(null)

/**
 * Gives the chat inside it its stored pictures, and shows the stored picture
 * that a press opens: in the window of an expanded picture on desktop, and
 * on its own page over the whole screen on a phone, as "Stored pictures" of
 * `file-pictures.md` says. The window shows the name of the file, Close,
 * and the zoom bar without Expand. The page shows Chat, which goes back to
 * the chat, and the name. Close, Chat, and Escape close it. Without
 * `value`, the chat reads no stored picture.
 */
export function StoredPicturesProvider(props: {
  value: ChatStoredPictures | null
  mobile: boolean
  children: ReactNode
}) {
  const { value } = props
  const [shown, setShown] = useState<ShownPicture | null>(null)
  const close = useCallback(() => setShown(null), [])
  const view = useMemo(
    () => (value ? { ...value, show: setShown } : null),
    [value],
  )
  const opened =
    shown && view ? (
      props.mobile ? (
        <StoredPicturePage close={close} picture={shown} />
      ) : (
        <ExpandedPicture close={close} picture={shown} />
      )
    ) : null
  return (
    <StoredPicturesContext.Provider value={view}>
      {props.children}
      {opened}
    </StoredPicturesContext.Provider>
  )
}

/** The stored pictures of the chat, or null where it reads none. */
export function useStoredPictures(): StoredPictureView | null {
  return useContext(StoredPicturesContext)
}
