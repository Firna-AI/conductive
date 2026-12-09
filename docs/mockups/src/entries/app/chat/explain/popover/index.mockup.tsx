import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const explainPopover = defineScreen({
  title: 'Just after Explain',
  description:
    'Cal pressed Explain. Explain has no prompt field, so the popover opened at once below the marked line, and the tab of the explanation opened at the end of the row. The agent works and has no answer yet, so the popover shows the working line under the quote. Stop ends the turn, and a follow-up steers it. The mark shows the spinner of a session tab, and the header shows Working. On a phone the popover is a sheet at half height. The child pages show the popover while the explanation runs, after a failed or stopped turn, while the cloud computer is stopped, with a long answer, and after Cal made it larger.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-running',
    explainMarks: 'asked',
    explainSession: 'working',
    explainOpen: 'popover',
  },
  useCasePaths: ['user-flows/explain-chat-text'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
