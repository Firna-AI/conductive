import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const sandboxRefused = defineScreen({
  title: 'Start refused',
  description:
    'The app refuses to start the sandbox, because Jonas, the owner of the workspace, is suspended. Cal, an active admin, views it. The chat history, the header, and the owner picker stay. The bar in place of the composer shows the words of the refusal and offers no Resume while the owner stays the same. A suspended org uses the same bar with its own words, as app/orgs/suspended/workspace shows.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, sandbox: 'refused' },

  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'reassign',
      title: 'Assign another owner',
      description:
        'Cal, an active admin, opens the owner picker in the header to assign another member in place of Jonas. With a new owner, the start is no longer refused.',
      props: { overlay: 'reassign' },
    },
    {
      slug: 'files',
      title: 'Files on a phone',
      description:
        "The Files tab of the workspace on a phone, while Jonas, the owner, is suspended. The panel says that the sandbox can't start, with the words of the refusal: the owner is suspended, and an admin can assign another member. The Terminal and Preview tabs show the same panel. A phone shows the bar only on the Chat tab, so each panel gives the whole refusal.",
      props: { focus: 'files' },
    },
  ],
})
