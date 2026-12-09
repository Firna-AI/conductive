import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../../screens/WorkspaceListScreen'

export const workspaceMenuRename = defineScreen({
  title: 'Rename a workspace',
  description:
    'Rename turns the name of Apple Pay button into a field in its row, with the name selected, so typing replaces it. Enter or a click outside the field saves the name, and Escape keeps the old one. An empty or unchanged name saves nothing. The branch takes the new name only until the sandbox creates the branch, and then keeps its name. A workspace that shows Untitled starts with an empty field. On a phone the field shows in the row of the list.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: { list: 'workspaces', menu: 'workspace-rename', palette: 'closed' },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'failed',
      title: 'Rename failed',
      description:
        'The new name, Apple Pay on checkout, did not save, because the app could not reach the server. The field keeps the draft, so Enter tries again, and Escape keeps the old name. A toast names what failed, with the message of the app.',
      props: { menu: 'workspace-rename-failed' },
    },
  ],
})
