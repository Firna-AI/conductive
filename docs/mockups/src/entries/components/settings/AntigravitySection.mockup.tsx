import { defineComponent } from '@mokly/mokly'
import { AntigravitySection } from '../../../components/settings/AntigravitySection'
import { googleSignIns } from '../../../fixtures/googleSignIns'

/** The Google sign-ins of a member, as `GoogleSignIn` gives each one. */
export const googleSignInsSchema = {
  type: 'array',
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['key', 'workspace', 'org', 'signedIn'],
    properties: {
      key: { type: 'string' },
      workspace: { type: 'string' },
      org: { type: 'string' },
      /** When the member signed in, such as `1 hour ago`. */
      signedIn: { type: 'string' },
    },
  },
} as const

/**
 * The Antigravity section of the Agents tab of the account, registered with
 * Mokly. Its pages show the sign-ins of Cal with the share setting off and
 * on, and an account without a sign-in.
 */
export const antigravitySection = defineComponent({
  slug: 'antigravity-section',
  title: 'Antigravity section',
  description:
    "The Antigravity section of the Agents tab of the account: the workspaces where the member signed in to Google, each with its org, the time of the sign-in, and Sign out. Then the switch that lets other members use the Google sign-in, with the warning that Google's terms forbid sharing a Google AI plan, and a muted note that a copy of a sign-in can outlive a lost access, until the member removes the access of Antigravity in the Google account. Its own page shows two sign-ins of Cal with the switch off.",
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['signIns', 'shared'],
    properties: {
      signIns: googleSignInsSchema,
      /** Other members' messages in the sessions of the member use the sign-in. */
      shared: { type: 'boolean' },
    },
  } as const,
  props: { signIns: googleSignIns, shared: false },
  render: (props) => (
    <AntigravitySection shared={props.shared} signIns={props.signIns} />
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
      slug: 'empty',
      title: 'No sign-in',
      description:
        'Cal has no Google sign-in yet: a muted line says to pick a Gemini model in a workspace to sign in to Google there.',
      props: { signIns: [] },
    },
  ],
})
