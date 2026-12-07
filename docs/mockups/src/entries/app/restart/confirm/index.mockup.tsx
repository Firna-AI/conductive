import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const restartConfirm = defineScreen({
  title: 'Restart while an agent works',
  description:
    'An agent works when the member presses Restart. A question says that Restart stops its turn and the commands that agents started, and that services and the commands in the terminals keep running. Cancel keeps the agent working.',
  rationale:
    'A close of a session with a running turn asks first too. A restart is a main way out of a stuck turn, so the question does not refuse the restart.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    overlay: 'restart-confirm',
    conversation: 'running',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
