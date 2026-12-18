import { defineScreen } from '@mokly/mokly'
import {
  emptyDialog,
  NewWorkspaceDialogScreen,
  newWorkspaceDialogSchema,
} from '../../../../screens/NewWorkspaceDialogScreen'

export const newWorkspaceDialog = defineScreen({
  title: 'Dialog',
  description:
    'New workspace as a dialog over the ready workspace, for a new account, or for a user who chose Dialog in Preferences. The dialog has no address, so links, a reload, and a new tab always open the page. The repository picker sits at the top left, and the org and the section of the new workspace at the top right. The message and its files fill the middle. The attach button, the Capabilities icon, and the model picker sit at the bottom left, as in the bar of the workspace chat, and Create, with the hint of the Enter key, sits at the bottom right, with Dictate just before it. The model picker opens the same menu as on the page, with the favourites first, as app/new-workspace/fast shows. Create is off until the message has text or a file, and each of its files is uploaded. On a computer, Enter creates the workspace, and Shift+Enter adds a line. Escape and a press outside close the dialog and keep the message, except while the create runs. The phone view is the New workspace page, because a phone always opens the page.',
  relatedDocs: [],
  propSchema: newWorkspaceDialogSchema,
  props: emptyDialog,
  useCasePaths: ['user-flows/create-workspace-dialog'],
  render: (props, context) => (
    <NewWorkspaceDialogScreen state={props} viewport={context.viewport} />
  ),
})
