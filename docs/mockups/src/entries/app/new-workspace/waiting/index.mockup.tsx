import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const waiting = defineScreen({
  title: 'Second message',
  description:
    'The sandbox of the new workspace still starts for the first time, and the workspace already has its title, Saved carts. The user sends a second message. It waits in the queue under the first one, and the start steps under both show the wait, so a queued message has no label of its own. The composer takes more messages from every member.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    workspace: 'saved-carts',
    sandbox: 'starting',
    conversation: 'queued-follow-up',
    banner: 'no-commits',
  },
  useCasePaths: ['user-flows/create-workspace', 'user-flows/retry-first-start'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
