import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../screens/orgSettingsState'

export const members = defineScreen({
  title: 'Members',
  description:
    'The members of Acme: an invite by email, then each member with their role and the workspaces that they own, and an open invite with its email. An admin changes a role, removes a member, and cancels an invite. A person joins with a GitHub account that has the invited email verified, because a GitHub login can be renamed and taken by another account. The app sets no member limit, because the product is free for now.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'members' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'remove',
      title: 'Remove a member',
      description:
        "An admin removes Priya. The dialog says that Priya loses access, and that Priya's workspaces move to the admin who removes the member. On a phone it is a sheet.",
      props: { dialog: 'remove-member' },
    },
    {
      slug: 'member',
      title: 'Seen by a member',
      description:
        'Priya, a member who is not an admin, sees the members and their roles, without the invite, the role menus, and Remove.',
      props: { viewer: 'member' },
    },
  ],
})
