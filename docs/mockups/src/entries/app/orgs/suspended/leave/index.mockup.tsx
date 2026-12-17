import { defineScreen } from '@mokly/mokly'
import { orgs } from '../../../../../fixtures/orgs'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const suspendedOrgLeave = defineScreen({
  title: 'Leave a suspended org',
  description:
    "Priya, a member who is not an admin, opens the General tab of Acme after the operator suspended it. The notice of the org is at the top. The name and the initials are read-only, and Leave org is the one action. It says that Priya can no longer open Acme, and that Priya's workspaces stay in it. Acme is the only org of Priya, so the rail shows only Acme. A member can still leave a suspended org, but Cal is the only admin of Acme, so his General tab, in app/orgs/suspended/settings, offers no Leave org.",
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, viewer: 'member', org: 'suspended' },
  render: (props, context) => (
    <OrgSettingsScreen
      railOrgs={[orgs.acme]}
      state={props}
      viewport={context.viewport}
    />
  ),
  variants: [
    {
      slug: 'confirm',
      title: 'Confirm the leave',
      description:
        "Priya confirms Leave org. The dialog says that Priya can no longer open Acme or read its chats, and that Priya's 2 workspaces stay in Acme. The app asks first, because no admin can invite a person while the org is suspended. On a phone it is a sheet. Leave org opens Get started in app/sign-in/get-started/no-org, because Acme was the last org of Priya.",
      props: { dialog: 'leave-org' },
    },
    {
      slug: 'leaving',
      title: 'Leaving',
      description:
        'Priya pressed Leave org, and the leave runs. A spinner leads Leave org, and the question takes no change: Cancel is off, and Escape and a press outside do nothing. The question stays open until the leave is done, so the error of a failed leave shows in it. On a phone, the sheet stays open in the same way. When the leave is done, Get started opens.',
      props: { dialog: 'leaving-org' },
    },
  ],
})
