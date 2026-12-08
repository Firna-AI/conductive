import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const googleSignIn = defineScreen({
  title: 'Google sign-in',
  description:
    'Cal opens a new session in Checkout address autocomplete and picks Gemini 4 Neon High, a model of Antigravity. He has no Google sign-in in this workspace, so a card over the composer asks him to sign in: "Sign in to Google to use Gemini 4 Neon". It says that Antigravity runs on his Google AI Pro or Ultra plan, and that he signs in once in this workspace. It links to Google\'s sign-in page, where he signs in, and it has a field for the code from Google\'s page, with Sign in. Only Cal sees the card. The picker names the model, Gemini 4 Neon High, with no agent name. The other steps of the card and a first message that waits for it are child pages, so this page shows only its canonical screen.',
  rationale:
    "Antigravity decision 1 C, which Cal chose on 7 December 2026: Google allows a Google AI subscription only in its own program, so the cloud computer runs Antigravity unmodified with the Google sign-in of the member, and the sign-in stays in that cloud computer. So the member signs in once in each workspace, from the chat, when a Gemini model is the model of the next message. Antigravity decision 3 B of 8 December 2026: the product names the agent Antigravity, and the picker names the Gemini models without it, as it names the GPT models of Codex. The address of Google's sign-in page and the code go only between the browser of the member and the cloud computer, and the chat history never holds them, because the code gives a one-time sign-in. So the card sits over the composer, as the Connect notice of an agent does, and not in the transcript that every member reads. A design call of the mockups on 8 December 2026: the card names the model in its title, as \"Connect Claude to use Opus 5.5\" does, and links to Google's page by name, because its address is long and only Google's page matters to the member.",
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    tab: 'new-session',
    modelChoice: 'gemini',
    googleSignIn: 'code',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
