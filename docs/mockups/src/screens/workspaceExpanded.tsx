import type { ReactNode } from 'react'
import { CheckoutMockupPage } from '../components/files/CheckoutMockupPage'
import { ExpandedPicture } from '../components/files/ExpandedPicture'
import { ReportPage } from '../components/files/ReportPage'
import { imageView } from '../entries/components/files/ImageView.mockup'
import { pictureZoomBar } from '../entries/components/files/PictureZoomBar.mockup'
import { CheckoutPicture, screenshotSize } from '../fixtures/pictures'
import { ExpandedPreview } from '../components/tools/ExpandedPreview'
import { previewTabLabel } from '../../../../src/ui/components/tools/previewCopy'
import { StorefrontPage } from '../components/tools/StorefrontPage'
import { diffPaths } from '../diffPaths'
import { checkoutMockup, checkoutMockupUrl } from '../fixtures/checkoutMockup'
import { branchPictures, contextFiles, splitPath } from '../fixtures/files'
import { detectedServers, openPort, previewUrl } from '../fixtures/previews'
import { reportUrl } from '../fixtures/reportFile'
import { paths } from '../paths'
import { openFile } from './workspaceFileTab'
import type { WorkspaceState } from './workspaceState'

/** The scale of the fitted screenshot in the large window. */
const windowScale = 0.5

/** checkout-mobile.png in its large window, fitted, over its zoom bar. */
function expandedPicture(): ReactNode {
  const name = splitPath(branchPictures.picture).name
  return (
    <ExpandedPicture closeTo={paths.image} title={name}>
      <imageView.Component
        bar={
          <pictureZoomBar.Component
            fitted
            moklyInstance="picture-zoom-bar"
            scale={windowScale}
          />
        }
        moklyInstance="image-view"
        size={screenshotSize}
      >
        <CheckoutPicture label={name} view="form" />
      </imageView.Component>
    </ExpandedPicture>
  )
}

/**
 * The page of the shown tab in its large window over the whole app, after
 * Expand: the picture of an image file, the page of the HTML report, the
 * page of the mockup of the checkout from its diff tab in Preview, or else
 * the page of the Preview tab of port 3000. Close shows the tab again.
 * Only the desktop has Expand.
 */
export function expandedPage(state: WorkspaceState): ReactNode {
  if (openFile(state) === 'image') return expandedPicture()
  if (openFile(state) === 'html') {
    return (
      <ExpandedPreview
        closeTo={paths.html}
        href={reportUrl}
        title={splitPath(contextFiles.report).name}
      >
        <ReportPage />
      </ExpandedPreview>
    )
  }
  if (openFile(state) === 'diff-html-preview') {
    return (
      <ExpandedPreview
        closeTo={diffPaths.html}
        href={checkoutMockupUrl}
        title={splitPath(checkoutMockup.path).name}
      >
        <CheckoutMockupPage />
      </ExpandedPreview>
    )
  }
  const server = detectedServers.find((each) => each.port === openPort)
  return (
    <ExpandedPreview
      closeTo={paths.preview}
      href={previewUrl}
      title={previewTabLabel(openPort, server)}
    >
      <StorefrontPage />
    </ExpandedPreview>
  )
}
