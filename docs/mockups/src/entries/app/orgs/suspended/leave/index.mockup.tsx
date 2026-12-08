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
    "Priya, a member who is not an admin, opens the General tab of Acme after the operator suspended it. The notice of the org is at the top. The name and the initials are read-only, and Leave org is the one action. It says that Priya can no longer open Acme, and that Priya's workspaces stay in it. Acme is the only org of Priya, so the rail shows only Acme.",
  rationale:
    'Nothing in a suspended org can change, but a member can still leave it, by the last-admin rule of decision 123. A member who is not an admin can always leave, so the General tab of Priya offers Leave org. Cal is the only admin of Acme, so the General tab of Cal, in app/orgs/suspended/settings, offers no Leave org. An org in use shows no Leave org on these screens.',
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
        "Priya confirms Leave org. The dialog says that Priya can no longer open Acme or read its chats, and that Priya's 2 workspaces stay in Acme. On a phone it is a sheet. Leave org opens Get started in app/sign-in/get-started/no-org, because Acme was the last org of Priya.",
      rationale:
        'A leave cannot simply be undone, because no admin can invite a person while the org is suspended. So the app asks first. The workspaces of a member who leaves move to the earliest active admin, as the rules of a leave say.',
      props: { dialog: 'leave-org' },
    },
    {
      slug: 'confirm-google',
      title: 'Confirm with a Google sign-in',
      description:
        'Priya has a Google sign-in, so the dialog adds a second paragraph: "Acme\'s cloud computers then no longer get your Google sign-in. A copy of the sign-in can outlive that. To end every copy, remove Antigravity\'s access in your Google account." The rest of the dialog stays as in the confirm state.',
      rationale:
        'Antigravity decision 4 E, which Cal chose on 8 December 2026: the sign-in of a person reaches the cloud computers of an org only while that person is a member of the org who is not suspended. Antigravity decision 7 B of the same day: the Worker gives the sign-in to each Antigravity turn, and a person who left gets no turn in the org, so its cloud computers no longer get the sign-in. Any process of a cloud computer can read the sign-in during a turn, so a copy can outlive that, and only Google ends it. The Leave dialog and the Agents tab of the account say so. A design call of the plan on 8 December 2026: the dialog adds the paragraph only for a person with a Google sign-in, because the words mean nothing to anyone else.',
      props: { dialog: 'leave-org-google' },
    },
    {
      slug: 'leaving',
      title: 'Leaving',
      description:
        'Priya pressed Leave org, and the leave runs. A spinner leads Leave org, and the question takes no change: Cancel is off, and Escape and a press outside do nothing. On a phone, the sheet stays open in the same way. When the leave is done, Get started opens.',
      rationale:
        'The question stays open until the leave is done, so the error of a failed leave shows in it.',
      props: { dialog: 'leaving-org' },
    },
  ],
})
