import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const filesImage = defineScreen({
  title: 'Image',
  description:
    'A press on checkout-mobile.png in All files opened it in the temporary tab, with its picture. The tab shows a PNG, JPEG, GIF, or WebP file up to its read limit as a picture. It knows an image by the name of the file, because the reads of the cloud computer do not give the correct type of each image. A larger image keeps the state of the limit, "Open this file in the terminal". The picture keeps its proportions and fits the width and the height of the tab. A smaller picture keeps its own size. The zoom bar under the picture holds Zoom out, the zoom as a percentage of the own size, Zoom in, Fit, and Expand on desktop. The wheel and a pinch zoom about the pointer, and a drag moves a zoomed picture. A double press zooms a fitted picture to its own size, and a zoomed picture fits again. The header keeps Download, and Copy is off, as for every file that is not text. Its row in the list is marked.',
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
