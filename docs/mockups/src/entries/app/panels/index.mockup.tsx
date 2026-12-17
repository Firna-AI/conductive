import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const panels = defineScreen({
  title: 'Panels',
  description:
    'On desktop the sidebar and the right column each have a handle on their inner edge, next to the chat. A third handle lies between the file lists and the tools panel of the right column. Here the user drags the handle of the right column to widen it. The toggle at the end of the header hides the right column, and the toggle beside the cog of Settings hides the sidebar. A phone has no columns to resize or hide. At rest a handle is a hairline, and its accent grip shows only on hover, on keyboard focus, and during a drag, so no panel gets an accent edge. The app remembers each width and the split.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, resize: 'right' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'split',
      title: 'Split of the right column',
      description:
        'The user drags the handle between the file lists and the tools panel up, so the tools panel takes more of the column. The handle crosses the column, and its grip shows in its middle.',
      props: { resize: 'split' },
    },
    {
      slug: 'right-hidden',
      title: 'Right column hidden',
      description:
        'The user hid the right column with the toggle at the end of the header. The chat and its header take the full width. The toggle now shows the right column again.',
      props: { resize: 'none', rightColumn: 'hidden' },
    },
    {
      slug: 'sidebar-hidden',
      title: 'Sidebar hidden',
      description:
        'The user hid the sidebar with the toggle beside the cog of Settings. The rail stays, and the main area takes the width of the sidebar.',
      props: { resize: 'none', sidebar: 'hidden' },
    },
    {
      slug: 'list-popover',
      title: 'Workspace list popover',
      description:
        'With the sidebar hidden, a click on the tile of the current org opens the workspace list as a popover beside the rail, over the workspace. It holds the whole sidebar. Its toggle beside the cog shows the sidebar again. A click on a workspace opens it and closes the popover, and so do Escape, a click outside, and a second click on the tile. Only the tile of the current org opens the popover, because a tile of another org opens that org.',
      props: { resize: 'none', sidebar: 'popover' },
    },
  ],
})
