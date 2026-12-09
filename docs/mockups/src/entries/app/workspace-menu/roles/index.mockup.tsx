import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../../screens/WorkspaceListScreen'

export const workspaceMenuRoles = defineScreen({
  title: 'Roles and read-only rows',
  description:
    'Priya, a member who is not an admin, right-clicks Apple Pay button, a workspace of Cal. Her menu has Move to section, Rename, and Copy link: only admins reassign, and only the owner and the admins archive. The rail shows her avatar. On a phone her sheet has the same three actions. No action is greyed out, because the menu shows only the actions that the person can use.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: { list: 'workspaces', menu: 'workspace-member', palette: 'closed' },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'own',
      title: 'A workspace of the member',
      description:
        'Priya right-clicks Pricing page copy, her own workspace. Her menu adds a line and Archive, because the owner of a workspace archives it.',
      props: { menu: 'workspace-own' },
    },
    {
      slug: 'archived',
      title: 'Archived rows of a member',
      description:
        'Priya opens the Archived group and right-clicks Checkout page redesign. Its menu has only Copy link, because an archived workspace does not move, take a new name, or archive again, and only an admin reassigns it. The row keeps Restore over its time, because every member can restore a workspace until its last day of Restore.',
      props: { menu: 'workspace-archived-member' },
    },
    {
      slug: 'suspended',
      title: 'Suspended org',
      description:
        'Acme after the operator suspended it. The org refuses each change to a workspace, so no row has Archive, and the menu of Apple Pay button has only Copy link, because it changes nothing.',
      props: { list: 'suspended', menu: 'workspace' },
    },
  ],
})
