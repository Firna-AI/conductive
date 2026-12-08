import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const googleSignIn = defineScreen({
  title: 'Google sign-in',
  description:
    'Cal opens a new session in Checkout address autocomplete and picks Gemini 4 Neon High, a model of Antigravity. He has no Google sign-in yet, so the notice of a missing login shows over the composer: "Sign in to Google to use Gemini 4 Neon". Its words say that Antigravity runs on his Google AI Pro or Ultra plan, and that he signs in once, for all his workspaces. Sign in to Google starts the sign-in in the cloud computer of this workspace. Send stays off, and only Cal sees the notice. The picker names the model, Gemini 4 Neon High, with no agent name. The steps of the sign-in, the notice on a stopped cloud computer, and a second workspace with no notice are child pages, so this page shows only its canonical screen.',
  rationale:
    'Antigravity decision 1 C, which Cal chose on 7 December 2026: Google allows a Google AI subscription only in its own program, so a cloud computer runs Antigravity unmodified with the Google sign-in of the member. Antigravity decision 7 B of 8 December 2026: the member signs in once, and the Worker gives that sign-in to each Antigravity turn in every workspace. Antigravity decision 8 C of 8 December 2026: the sign-in of a workspace runs in the cloud computer of that workspace. Antigravity decision 6, a design call of the plan on 8 December 2026 after Antigravity decision 8 C: no message waits for a sign-in, so the notice of a missing login shows and Send stays off, as for Claude and Codex. A design call of the plan on 8 December 2026: a pick of a Gemini model alone starts nothing, so the member chooses to spend the cloud time with Sign in to Google. Antigravity decision 3 B of 8 December 2026: the product names the agent Antigravity, and the picker names the Gemini models without it. A design call of the mockups on 8 December 2026: the notice has the look of the notice of an agent that is not connected, such as "Connect Claude to use Opus 5.5", and its words name the plan, because a member can pick a Gemini model without knowing that it needs a Google sign-in.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    tab: 'new-session',
    modelChoice: 'gemini',
    googleSignIn: 'start',
  },
  useCasePaths: ['user-flows/sign-in-to-google'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
