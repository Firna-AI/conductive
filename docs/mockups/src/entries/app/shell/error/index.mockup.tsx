import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const sandboxError = defineScreen({
  title: 'Sandbox error',
  description:
    "The sandbox didn't start. The bar under the chat shows the message that the app saved for the start, the chat history stays, and Try again retries the start. The bar shows the saved message of each failed start, because a start that passed its time limit has no error code of its own. All files and Changes keep the lists that the workspace saved.",
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, sandbox: 'error' },

  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'time-limit',
      title: 'Start time limit',
      description:
        'The resume did not finish within the 20-minute limit of a start, for example because the startup script never ended. The bar names the limit, the chat history stays, and Try again starts the sandbox again. The limit covers the whole start, from the allocation to the startup script, with every retry.',
      props: { startError: 'time-limit' },
    },
  ],
})
