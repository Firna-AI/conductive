import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const skillTabStopped = defineScreen({
  title: 'Cloud computer stopped',
  description:
    'The cloud computer stopped while Cal read the chat. The press on the chip opened the skill tab, and the open started the cloud computer again, as the open of a file tab does. The header of the workspace shows Starting. In place of the text, the tab waits for the start, with no Resume, also on a phone, because a Resume for a moment would be noise. When the start ends, the tab reads the text. When the cloud computer stops while the tab shows the text, the text stays, as a file stays in its tab.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'skill-answer',
    focus: 'files',
    sandbox: 'starting',
    tab: 'skill',
    temporary: 'opened',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'before-text',
      title: 'Stopped before the text came',
      description:
        'The cloud computer stopped while the tab still read the text of plans. The header of the workspace shows Stopped. In place of "Opening the skill", the tab shows the stopped state with Resume, also on a phone. Resume starts the cloud computer, and the tab then reads the text. A later start that fails shows Try again in the same way.',
      props: { sandbox: 'stopped', tab: 'skill-loading' },
    },
  ],
})
