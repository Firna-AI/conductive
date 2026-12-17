import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

const flow = ['user-flows/retry-first-start']

export const startFailed = defineScreen({
  title: 'First start failed',
  description:
    'The first start of the new workspace failed, and Lisbon stays in General for every member of the org. It keeps its chat and its queue, so no message goes back to a composer. The bar shows the message that the app saved for the start, and Try again starts a new sandbox. The two messages wait in the queue, and the composer under the bar takes more. Only a failed first start keeps the composer, and a failed resume shows its bar in place of the composer, as app/shell/error shows. The files and the tools show the error, because the workspace has no files yet.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    workspace: 'saved-carts',
    sandbox: 'error',
    conversation: 'queued-follow-up',
    banner: 'no-commits',
  },
  useCasePaths: flow,
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'member',
      title: 'Another member',
      description:
        'Priya, a member who is not the owner, opens Lisbon from her list. She sees the same error, the queue, and Try again. Only the owner and the admins archive a workspace, so she sees no Archive. She writes a message, and Send is on. Her message uses the login of Cal, who started the session.',
      props: { viewer: 'member', composer: 'draft' },
      useCasePaths: flow,
    },
    {
      slug: 'files',
      title: 'Files on a phone',
      description:
        "The Files tab of a phone after the failed first start. The panel says that the sandbox couldn't start and that the chat is saved, with Try again. The Terminal and Preview tabs show the same panel, because a phone shows the bar of the chat only on the Chat tab.",
      props: { focus: 'files' },
    },
  ],
})
