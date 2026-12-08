import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const restartFailed = defineScreen({
  title: 'The restart failed',
  description:
    'The cloud computer did not start again after Restart. The workspace shows Couldn\'t start, with the message "The cloud computer didn\'t restart. Try again." and Try again.',
  rationale:
    'Restart restarts the whole cloud computer (instabox decision 10 A), so its failure names the cloud computer (design call 42). The automatic restart when the agents are away restarts only the software of the cloud computer, so its failure keeps the words "The software didn\'t restart. Try again."',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, sandbox: 'error', startError: 'restart' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
