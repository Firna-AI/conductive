import { defineScreen } from '@mokly/mokly'
import {
  emptyDialog,
  NewWorkspaceDialogScreen,
  newWorkspaceDialogSchema,
} from '../../../../../screens/NewWorkspaceDialogScreen'

export const newWorkspaceDialogNotCreated = defineScreen({
  title: 'Not created',
  description:
    'The create request did not reach the server. A first start that fails later keeps its workspace, so the dialog shows only a create request that failed. The dialog stays open with the message, and the notice says that the workspace was not created, with Try again.',
  relatedDocs: [],
  propSchema: newWorkspaceDialogSchema,
  props: { ...emptyDialog, draft: 'message', result: 'error' },
  render: (props, context) => (
    <NewWorkspaceDialogScreen state={props} viewport={context.viewport} />
  ),
})
