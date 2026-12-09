import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const explain = defineScreen({
  title: 'Explain',
  description:
    'Cal selected one line of the answer and pressed Explain. The app wrote a prompt with the context that the agent needs and sent it at once, so a new session explains the line. Its tab opened at the end of the row, and Address autocomplete stays the shown tab. The popover by the marked line shows the quote at its top, then the work of the turn folded into one line, the short answer, and the time of the turn. It hides the written prompt, because the quote names what the chat is about. It has no dim, because the parent chat stays live around it. The follow-up field sends more messages to the explanation. Expand shows its tab, and the close button leaves the mark. On a phone the popover is a sheet at half height, so the marked line stays in view above it. The child pages show the selection with Explain, the popover in each state, the marks, a closed explanation, the tab, and a read-only workspace.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-running',
    explainMarks: 'asked',
    explainSession: 'answered',
    explainOpen: 'popover',
  },
  useCasePaths: ['user-flows/explain-chat-text'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
