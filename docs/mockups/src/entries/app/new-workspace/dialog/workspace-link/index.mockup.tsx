import { defineScreen } from '@mokly/mokly'
import {
  emptyDialog,
  NewWorkspaceDialogScreen,
  newWorkspaceDialogSchema,
} from '../../../../../screens/NewWorkspaceDialogScreen'

export const newWorkspaceDialogLink = defineScreen({
  title: 'Workspace link',
  description:
    'The task names an earlier workspace. Cal pasted the link of Checkout address autocomplete, the workspace under the dialog, and the message shows it as a chip at once, with the ready state that the list shows. The first message keeps the plain link. Create is on.',
  relatedDocs: [],
  propSchema: newWorkspaceDialogSchema,
  props: { ...emptyDialog, draft: 'workspace-link' },
  render: (props, context) => (
    <NewWorkspaceDialogScreen state={props} viewport={context.viewport} />
  ),
})
