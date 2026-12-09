import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const attachmentsQueued = defineScreen({
  title: 'Files of a first message',
  description:
    'The first message of a new workspace carries a sketch and some notes, each as a chip at its place in the text. The sandbox starts for the first time, and the message waits until the sandbox is ready. Until the message goes out to the agent, a press on a chip opens nothing, because the app copies the files into the sandbox only when the turn starts.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    workspace: 'saved-carts',
    sandbox: 'starting',
    conversation: 'queued-files',
    banner: 'no-commits',
    composer: 'empty',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
