import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountAgents, accountSchema } from '../../../../screens/accountState'

export const accountAntigravity = defineScreen({
  title: 'Antigravity',
  description:
    'The Agents tab of Cal with the switch "Let other members use your Google sign-in" of the Antigravity section on. Its hint says that other members\' messages in the sessions of Cal use his Google sign-in. The warning under it stays: "Google\'s terms forbid sharing a Google AI plan with other people." The section lists Checkout address autocomplete of Acme and Search ranking of Futex, each with the time of its sign-in and Sign out. A muted note ends the section: a copy of a sign-in can outlive a lost access to an org, and a removal of the access of Antigravity in the Google account ends every copy.',
  rationale:
    'Antigravity decision 2 A, which Cal chose on 7 December 2026: the share setting of a Google sign-in follows the rule of a Claude subscription. It starts off, the owner can turn it on, and the app warns that the terms of Google forbid sharing, because they forbid an entitlement shared across users. The warning shows in both values, so the owner reads it before a change. Antigravity has no API key, no own endpoint, and no org login, because Google allows its plans only in its own program and forbids pooling. So the section has no Connect, and the member signs in from the chat of each workspace. Sign out signs out of Google in that workspace, and the cloud computer removes the Google profile folder of the member. Antigravity decision 4 E of 8 December 2026: the cloud computers of an org remove the Google sign-ins of a person who may no longer use the org, and the note says that a copy can outlive that removal, and how to end every copy. A design call of the mockups on 8 December 2026: the share setting covers every Google sign-in of the member, because the app keeps one share setting for the Antigravity agent of each member.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: accountSchema,
  props: { ...accountAgents, antigravity: 'shared' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'none',
      title: 'No Google sign-in',
      description:
        'Cal has no Google sign-in in any workspace. In place of the list, a muted line says "Pick a Gemini model in a workspace to sign in to Google there." The share setting, off, its warning, and the note stay, because the share setting covers each later sign-in too.',
      props: { antigravity: 'none' },
    },
  ],
})
