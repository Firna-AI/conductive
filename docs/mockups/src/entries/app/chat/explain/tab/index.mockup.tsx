import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const explainTab = defineScreen({
  title: 'Expand',
  description:
    'Expand showed the tab of the explanation, at the end of the row, after Address autocomplete. The tab shows the whole chat, with the written prompt as its first message: the line that names the quote, the message ID and the session chip of Address autocomplete, the quote with the lines around it, and the instruction to the agent. So the tab hides nothing that the popover leaves out. The prompt holds no more of the parent chat, because the agent reads the parent session with `read_session` when it needs more. On a phone the tab shows at the end of the session tabs.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-running',
    tab: 'explanation',
    conversation: 'explanation',
    explainMarks: 'asked',
    explainSession: 'answered',
  },
  useCasePaths: ['user-flows/explain-chat-text'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
