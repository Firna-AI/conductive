import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const filesImage = defineScreen({
  title: 'Image',
  description:
    'A press on checkout-mobile.png in All files opened it in the temporary tab, with its picture. The picture keeps its proportions and fits the width and the height of the tab. A smaller picture keeps its own size. The zoom bar under the picture holds Zoom out, the zoom as a percentage of the own size, Zoom in, Fit, and Expand on desktop. The wheel and a pinch zoom about the pointer, and a drag moves a zoomed picture. A double press zooms a fitted picture to its own size, and a zoomed picture fits again. The header keeps Download, and Copy is off, as for every file that is not text. Its row in the list is marked. The other states are child pages, so this page shows only its canonical screen.',
  rationale:
    'The user chose option B of decision 265 on 10 November 2026: the file tab shows a PNG, JPEG, GIF, or WebP file up to its read limit as a picture, for every image of the workspace. The tab knows an image by the name of the file, because the reads of the cloud computer give no image type for each image. An image over the read limit shows the notice of a file over the limit, with Download, as app/files/too-large shows. Cal asked on 4 December 2026 to download a file of any size, and download decisions 1 A and 2 D of 5 December 2026 let Download save a file of each size. An SVG file shows as a picture too, with a switch to its source, as app/files/image/svg shows, from option A of SVG decision 1, which Cal chose on 1 December 2026. Cal asked on 22 November 2026 for a zoom with the wheel and with a control, and for a way to expand the picture, because the detail of a wide screenshot was too small to read. A press opens an image in the temporary tab, as it opens each file, from option B of decision 284, which the user chose on 11 November 2026.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'all',
    focus: 'files',
    tab: 'image',
    temporary: 'opened',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
