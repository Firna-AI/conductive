import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../../screens/NewWorkspaceScreen'

export const suspendedOrgNewWorkspace = defineScreen({
  title: 'New workspace in a suspended org',
  description:
    'The New workspace page of Acme opens from an old tab or a saved address after the operator suspended Acme. The refused bar of a workspace takes the place of the composer, with the words of the org: the org is suspended, and questions go to the abuse address. The empty chat invites no first message, because a first message cannot create the workspace, and the sidebar has no New workspace.',
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, org: 'suspended' },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
