import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../../screens/WorkspaceListScreen'

export const workspaceMenuReassign = defineScreen({
  title: 'Reassign to',
  description:
    'Reassign to opens the members of Acme beside the menu, with Cal, the owner of Apple Pay button, checked, and the note that each session keeps its agent login. These are the choices of the owner in the header of a workspace. A new owner does not stop the cloud computer. On a phone the sheet shows the members in place of the menu.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: { list: 'workspaces', menu: 'workspace-reassign', palette: 'closed' },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'archived',
      title: 'An archived row',
      description:
        'Cal, an admin, opens the Archived group and right-clicks Checkout page redesign. Its menu has only Reassign to and Copy link, because an archived workspace does not move, take a new name, or archive again. Restore stays on the row, over its time, as for every member. On a phone the sheet has the same two actions.',
      props: { menu: 'workspace-archived-row' },
    },
  ],
})
