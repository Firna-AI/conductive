import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

/** The new workspace whose first message runs on Gemini 4 Neon High. */
const geminiWorkspace = {
  ...readyWorkspace,
  workspace: 'saved-carts',
  conversation: 'queued',
  banner: 'no-commits',
  modelChoice: 'gemini',
} as const

export const googleFirstMessage = defineScreen({
  title: 'First message',
  description:
    'Cal created Saved carts from New workspace with Gemini 4 Neon High. The cloud computer is ready, and Cal has no Google sign-in in a new workspace, so the first message waits in its session behind the sign-in card. The card links to Google\'s sign-in page and has the field of the code, and a line under it says "Your message runs after you sign in." The message has no label of its own, and the composer takes more messages.',
  rationale:
    'The design of the Antigravity plan: a first message with a Gemini model, in a new workspace or in a workspace without a sign-in of its sender, waits in its session behind the sign-in card, and it runs after the sign-in. The user removed the label under each queued message on 10 November 2026, so the card names the wait, as the start steps name the wait for a cloud computer.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: workspaceStateSchema,
  props: { ...geminiWorkspace, googleSignIn: 'code' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'starting',
      title: 'During the start',
      description:
        'The cloud computer of Saved carts still starts, and the start steps show under the first message. The sign-in card shows at once, and it says "Getting the sign-in link" until the cloud computer is ready and gives the address of Google\'s sign-in page.',
      rationale:
        'A design call of the mockups on 8 December 2026: the card shows from the first second, so Cal learns at once that a Google sign-in comes before the message runs. The sign-in starts in the cloud computer, so its address comes only after the start.',
      props: { sandbox: 'starting', googleSignIn: 'address' },
    },
    {
      slug: 'signed-in',
      title: 'Signed in',
      description:
        'Google accepted the code. The card says "Signed in to Google", and the first message goes to Antigravity: its first turn reads src/lib/cart.ts, and the composer shows Stop.',
      props: { conversation: 'google-first-turn', googleSignIn: 'done' },
    },
  ],
})
