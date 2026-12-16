import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../screens/NewWorkspaceScreen'

export const newWorkspaceLink = defineScreen({
  title: 'Workspace link',
  description:
    'The first message names an earlier workspace. Cal pasted the link of Checkout address autocomplete, and the message box shows it as a chip at once, with the stopped state of that workspace. The first message keeps the plain link, and the agent of the new workspace reads it.',
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, draft: 'workspace-link' },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
