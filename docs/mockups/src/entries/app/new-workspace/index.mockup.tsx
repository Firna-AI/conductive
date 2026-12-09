import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../screens/NewWorkspaceScreen'

export const newWorkspace = defineScreen({
  title: 'New workspace',
  description:
    'A new workspace is an empty chat: a compact repository picker, and the composer with its files, the Capabilities icon, and its model picker. Sending the first message creates the workspace. The page has no right column, because there are no files until the workspace exists. The Capabilities icon opens what the agents of the new workspace can use, as app/new-workspace/capabilities shows.',
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: newWorkspaceForm,
  useCasePaths: ['user-flows/create-workspace'],
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
