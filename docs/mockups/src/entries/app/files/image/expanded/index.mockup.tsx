import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesImageExpanded = defineScreen({
  title: 'Expanded picture',
  description:
    'A press on Expand in the zoom bar showed checkout-mobile.png in a large window over the whole app, the rail and the sidebar too, on the dim layer of a dialog. The header of the window names the file and holds Close. The picture fits the window as it opens, over the zoom bar without Expand, and it zooms and moves as in the tab. Close, Escape, and a press on the dim layer close the window, and the picture stays in its tab. While the window shows, the keys of the app do nothing, and Tab stays in the window. A phone shows the picture across the whole screen already, so it has no Expand.',
  rationale:
    'Cal asked on 22 November 2026 for a way to expand a picture. The window is the large window of an expanded Preview tab, from 20 November 2026, so the app has one way to show a tab larger.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'all',
    focus: 'files',
    tab: 'image',
    temporary: 'opened',
    overlay: 'expanded-page',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
