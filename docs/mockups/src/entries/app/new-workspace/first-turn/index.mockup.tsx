import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const firstTurn = defineScreen({
  title: 'First turn',
  description:
    'The sandbox is ready, and the agent works on the first message. The second message from the queue went to the agent too, which reads it at its next step. The workspace and its session tab keep the title Saved carts, which they took during the start. A small model of the operator writes the title, not the agent of the turn, so the name is ready before the turn starts. The branch calummoore/saved-carts-7k2q took the title before the sandbox created it, and has no changes yet.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    workspace: 'saved-carts',
    conversation: 'first-turn',
    banner: 'no-commits',
  },
  useCasePaths: ['user-flows/create-workspace', 'user-flows/link-a-workspace'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
