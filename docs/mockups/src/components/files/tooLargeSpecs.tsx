import { File } from 'lucide-react'
import { actionButton } from '../../entries/components/common/actions.mockup'
import { emptyState } from '../../entries/components/common/EmptyState.mockup'
import { largeFile } from '../../fixtures/files'
import type { FileSpec } from './fileSpecs'

/**
 * The views of the tab of a file over the read limit: with Download, and
 * after a download that did not start.
 */
export type TooLargeView = 'too-large' | 'too-large-not-started'

/**
 * The tab of the large file, over the read limit of 5 MB of a file tab,
 * from download decision 1 A. A notice takes the place of the text. Its
 * title leads with Download, as the notice of a binary file does, and the
 * size line under it gives the limit and the size of the file. The notice
 * and the header offer Download, and Copy is off, because the page holds
 * no text of the file. After a download that did not start, the header
 * says so, and both Download buttons stay, so a press tries again.
 */
export function tooLargeSpec(view: TooLargeView): FileSpec {
  return {
    path: largeFile.path,
    icon: File,
    content: (
      <emptyState.Component
        action={
          <actionButton.Component moklyInstance="download-large-file">
            Download
          </actionButton.Component>
        }
        body={`Files up to 5 MB open here. This one has ${largeFile.size}.`}
        icon="file-warning"
        moklyInstance="too-large-file"
        title="Download this file to open it"
      />
    ),
    noText: true,
    status:
      view === 'too-large-not-started'
        ? "The download didn't start. Try again."
        : undefined,
  }
}
