import { defineComponent } from '@mokly/mokly'
import { accountSignInLinks } from '../../../antigravityPaths'
import { AntigravitySection } from '../../../components/settings/AntigravitySection'
import { googleSignInRowSchema } from './loginSchemas'

/**
 * The Antigravity section of the Agents tab of the account, registered with
 * Mokly. Its pages show the one Google sign-in of Cal with the share
 * setting off and on, the switch for turns that no person typed on, Sign
 * in to Google, and two steps of a sign-in.
 */
export const antigravitySection = defineComponent({
  slug: 'antigravity-section',
  title: 'Antigravity section',
  description:
    "The Antigravity section of the Agents tab of the account: the one Google sign-in of the member, with Signed in, the Google account, and Sign out. Under it, the switch that lets other members use the Google sign-in, with the warning that Google's terms forbid sharing a Google AI plan, then the switch that lets turns that no person typed use the Google sign-in. A muted note ends the section: a copy of the sign-in can outlive a lost access, until the member removes the access of Antigravity in the Google account. Without a sign-in, the row offers Sign in to Google, and the steps of the sign-in computer open under it. Its own page shows the sign-in of Cal with both switches off.",
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['row', 'shared', 'turns'],
    properties: {
      row: googleSignInRowSchema,
      /** Other members' messages in the sessions of the member use it. */
      shared: { type: 'boolean' },
      /**
       * Turns that no person typed, such as automation runs, agent calls,
       * and watch wakes, can run Gemini models on the Google sign-in.
       */
      turns: { type: 'boolean' },
    },
  } as const,
  props: {
    row: { state: 'signed-in', links: accountSignInLinks },
    shared: false,
    turns: false,
  },
  render: (props) => (
    <AntigravitySection
      row={props.row}
      shared={props.shared}
      turns={props.turns}
    />
  ),
  variants: [
    {
      slug: 'shared',
      title: 'Shared',
      description:
        "The switch is on, and its hint says that other members' messages in the sessions of Cal use his Google sign-in. The warning stays.",
      props: { shared: true },
    },
    {
      slug: 'turns',
      title: 'Turns that no person typed',
      description:
        'The switch "Let turns that no person typed use your Google sign-in" is on, and its hint says that automations, agent calls, and watch wakes run Gemini models on the sign-in of Cal. The share setting stays off.',
      props: { turns: true },
    },
    {
      slug: 'none',
      title: 'No sign-in',
      description:
        'Cal has no Google sign-in: the row offers Sign in to Google, and no switch shows.',
      props: { row: { state: 'none', links: accountSignInLinks } },
    },
    {
      slug: 'starting',
      title: 'Sign-in computer starts',
      description:
        'After Sign in to Google, a sign-in computer starts under the row: a spinner, the hint that this can take about a minute, and Cancel.',
      props: { row: { state: 'starting', links: accountSignInLinks } },
    },
    {
      slug: 'code',
      title: 'Code',
      description:
        "The link to Google's sign-in page and the field of the code, with Sign in, then Cancel.",
      props: { row: { state: 'code', links: accountSignInLinks } },
    },
  ],
})
