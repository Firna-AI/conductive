import type { ReactNode } from 'react'
import type { Viewport } from '@mokly/mokly'
import { ExpandedPicture } from '../components/files/ExpandedPicture'
import { StoredPicturePage } from '../components/files/StoredPicturePage'
import { imageView } from '../entries/components/files/ImageView.mockup'
import { pictureZoomBar } from '../entries/components/files/PictureZoomBar.mockup'
import { answerShot } from '../fixtures/answerFiles'
import { screenshotCopy } from '../fixtures/attachments'
import { splitPath } from '../fixtures/files'
import {
  CheckoutPicture,
  screenshotSize,
  type CheckoutView,
} from '../fixtures/pictures'
import {
  storedPicturePaths,
  type StoredPictureKind,
} from '../storedPicturePaths'
import type { WorkspaceState } from './workspaceState'

/** The overlay of a stored picture: of the agent picture, or of the attachment. */
type StoredOverlay = 'stored-picture' | 'stored-attachment'

/** The kind of chat picture of the stored picture of each overlay. */
const overlayKinds = {
  'stored-picture': 'answer',
  'stored-attachment': 'attachment',
} as const satisfies Record<StoredOverlay, StoredPictureKind>

/** The scale of the fitted screenshot in the large window of a desktop. */
const windowScale = 0.5

/** The scale of the fitted screenshot on the page of a phone. */
const pageScale = 0.42

/**
 * The picture of a stored picture: the screenshot after.png of the answer, or
 * the attached screenshot of the sent message, with what each shows.
 */
function storedPicture(overlay: StoredOverlay): {
  name: string
  view: CheckoutView
} {
  if (overlay === 'stored-attachment') {
    return { name: screenshotCopy.name, view: 'covered' }
  }
  return { name: splitPath(answerShot).name, view: 'fixed' }
}

/**
 * The chat under the stored picture, which Close or the way back shows: the
 * sent message or the answer, of a stopped or an archived workspace.
 */
function chatUnder(state: WorkspaceState, overlay: StoredOverlay): string {
  const drawn = state.sandbox === 'archived' ? 'archived' : 'stopped'
  return storedPicturePaths[overlayKinds[overlay]][drawn].chat
}

/**
 * The stored picture of a chat picture, which a press on the picture or on the
 * chip of an attached image opens while the cloud computer does not run,
 * with no resume (stored picture design call 10). A desktop shows it in
 * the window of an expanded picture, over its zoom bar without Expand. A
 * phone shows it on its own page, with the way back to the chat.
 */
export function storedCopy(
  state: WorkspaceState,
  overlay: StoredOverlay,
  viewport: Viewport,
): ReactNode {
  const { name, view } = storedPicture(overlay)
  const phone = viewport === 'mobile'
  const back = chatUnder(state, overlay)
  const picture = (
    <imageView.Component
      bar={
        <pictureZoomBar.Component
          fitted
          moklyInstance="picture-zoom-bar"
          scale={phone ? pageScale : windowScale}
        />
      }
      moklyInstance="image-view"
      size={screenshotSize}
    >
      <CheckoutPicture label={name} view={view} />
    </imageView.Component>
  )
  return phone ? (
    <StoredPicturePage back={{ label: 'Chat', to: back }} title={name}>
      {picture}
    </StoredPicturePage>
  ) : (
    <ExpandedPicture closeTo={back} title={name}>
      {picture}
    </ExpandedPicture>
  )
}
