import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesImageCannotDraw = defineScreen({
  title: 'Image that does not draw',
  description:
    'social-card.png has the name of a picture, but the browser cannot draw its bytes. The tab shows "Download this file to open it", as for each binary file, with Download.',
  rationale:
    'A damaged file or a file with a wrong name still opens: its download gives the member the bytes, as for every other binary file.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'all',
    focus: 'files',
    temporary: 'opened',
    tab: 'image-not-drawn',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
