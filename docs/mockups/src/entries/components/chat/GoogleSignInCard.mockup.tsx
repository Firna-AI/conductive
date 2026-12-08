import { defineComponent } from '@mokly/mokly'
import {
  newWorkspaceSignInLinks,
  workspaceSignInLinks,
} from '../../../antigravityPaths'
import { GoogleSignInCard } from '../../../components/chat/GoogleSignInCard'
import { googleSignInSteps } from '../../../components/chat/googleSignInCopy'
import { geminiChoice } from '../../../fixtures/agents'
import {
  googleAccountEmail,
  googleSignInCauses,
} from '../../../fixtures/googleSignIns'
import { googleSignInLinksSchema } from '../settings/loginSchemas'

/**
 * The Google sign-in of Antigravity over a composer, registered with Mokly.
 * Its pages show the notice, the steps in a cloud computer, a failure, and
 * the done sign-in.
 */
export const googleSignInCard = defineComponent({
  slug: 'google-sign-in-card',
  title: 'Google sign-in card',
  description:
    "The Google sign-in over a composer, which only the member who signs in sees, while a Gemini model of Antigravity is the model of the next message and the member has no Google sign-in. It starts as the notice of a missing login, with Sign in to Google. Then a card shows the steps: the start of a sign-in computer or the wait for the link, Google's sign-in page and the field of the code, a failure or an expired link with Try again, and the done sign-in with the Google account. Its own page shows the link and the empty field of the code.",
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['step', 'model', 'links', 'email'],
    properties: {
      /** The step of the sign-in, as `GoogleSignInStep` lists them. */
      step: { enum: googleSignInSteps },
      /** The Gemini model of the next message, which the title names. */
      model: { type: 'string' },
      links: googleSignInLinksSchema,
      /** The Google account of a done sign-in. */
      email: { type: 'string' },
      /** The cause of a failed sign-in, from the Worker. */
      cause: { type: 'string' },
      /** The cloud computer of the workspace does not run. */
      stopped: { type: 'boolean' },
    },
  } as const,
  props: {
    step: 'code',
    model: geminiChoice.model,
    links: workspaceSignInLinks,
    email: googleAccountEmail,
  },
  render: (props) => (
    <GoogleSignInCard
      cause={props.cause}
      email={props.email}
      links={props.links}
      model={props.model}
      step={props.step}
      stopped={props.stopped}
    />
  ),
  variants: [
    {
      slug: 'start',
      title: 'Notice',
      description:
        'The notice of a missing Google sign-in: its title names the model, its words say that Antigravity runs on the Google AI plan of the member, who signs in once for all their workspaces, and Sign in to Google starts the sign-in.',
      props: { step: 'start' },
    },
    {
      slug: 'starting',
      title: 'Sign-in computer starts',
      description:
        'In New workspace, Sign in to Google starts a sign-in computer: a spinner, the words that a cloud computer starts for the sign-in, the hint that this can take about a minute, and Cancel.',
      props: { step: 'starting', links: newWorkspaceSignInLinks },
    },
    {
      slug: 'failed',
      title: 'Failed',
      description:
        "The sign-in failed: the cause of the Worker in rose, after an icon, and Try again. Here Antigravity didn't install in the cloud computer.",
      props: { step: 'failed', cause: googleSignInCauses.workspace },
    },
    {
      slug: 'done',
      title: 'Done',
      description:
        'The sign-in is done: a check, and the words that name the Google account and say that Gemini models now run in all the workspaces of the member.',
      props: { step: 'done' },
    },
  ],
})
