import { defineComponent } from '@mokly/mokly'
import { antigravityPaths } from '../../../antigravityPaths'
import { GoogleSignInCard } from '../../../components/chat/GoogleSignInCard'
import { googleSignInSteps } from '../../../components/chat/googleSignInCopy'
import { geminiChoice } from '../../../fixtures/agents'

/**
 * The sign-in card of Antigravity over the composer, registered with Mokly.
 * Its pages show each step of the card.
 */
export const googleSignInCard = defineComponent({
  slug: 'google-sign-in-card',
  title: 'Google sign-in card',
  description:
    "The card over the composer that asks a member to sign in to Google before a Gemini model of Antigravity can run in the workspace. Only that member sees it. It links to Google's sign-in page and takes the code from Google's page. Its own page shows the link and the empty field of the code.",
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['step', 'model', 'waits'],
    properties: {
      /** The step of the sign-in, as `GoogleSignInStep` lists them. */
      step: { enum: googleSignInSteps },
      /** The Gemini model of the next message, which the title names. */
      model: { type: 'string' },
      /** A message of the member waits in the session for the sign-in. */
      waits: { type: 'boolean' },
      /** Where Sign in leads in the catalogue. */
      signInTo: { type: 'string', minLength: 1 },
    },
  } as const,
  props: {
    step: 'code',
    model: geminiChoice.model,
    waits: false,
    signInTo: antigravityPaths.done,
  },
  render: (props) => (
    <GoogleSignInCard
      model={props.model}
      signInTo={props.signInTo}
      step={props.step}
      waits={props.waits}
    />
  ),
  variants: [
    {
      slug: 'address',
      title: 'Waiting for the address',
      description:
        "The cloud computer gets the address of Google's sign-in page: a spinner and its words.",
      props: { step: 'address' },
    },
    {
      slug: 'wrong-code',
      title: 'Wrong code',
      description:
        "Google didn't accept the pasted code. The field keeps it, and the cause under the field says to paste it again from Google's page.",
      props: { step: 'wrong-code' },
    },
    {
      slug: 'waits',
      title: 'A message waits',
      description:
        'A first message of the member waits for the sign-in, so a line under the field says that it runs after the sign-in.',
      props: { waits: true },
    },
    {
      slug: 'done',
      title: 'Done',
      description:
        'The sign-in is done: a check, and the words that Gemini models now run in this workspace.',
      props: { step: 'done' },
    },
  ],
})
