import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const terminalSharedSize = defineScreen({
  title: 'A size that another viewer set',
  description:
    'Another viewer of Terminal 1, with a larger panel, typed last, so the terminal has the size of that panel. All viewers share one size, because the terminal passes the raw output of the shell. This viewer shows the whole screen in smaller text, with the same line breaks as the other viewer. When the user types here, this panel sets the size, and the text gets its normal size again.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'running',
    banner: 'none',
    tool: 'terminal',
    terminals: 'shared-larger',
    focus: 'tool',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'smaller',
      title: 'A smaller size',
      description:
        'Another viewer with a smaller panel, such as a phone, typed last. This viewer shows the screen at that size, and empty space follows it. A thin line marks the edge of the shared size. Larger text would not help, because the shell writes its lines for the shared size.',
      props: { terminals: 'shared-smaller' },
    },
  ],
})
