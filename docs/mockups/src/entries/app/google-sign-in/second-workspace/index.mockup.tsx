import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const googleSecondWorkspace = defineScreen({
  title: 'A second workspace',
  description:
    'Cal signed in to Google once, in Checkout address autocomplete. In Saved carts, another workspace of Acme, his first message runs on Gemini 4 Neon High with no notice and no card: its first turn reads src/lib/cart.ts, and the composer shows Stop. The picker shows Gemini 4 Neon High. Each other workspace of Cal, in any org, runs his Gemini models in the same way.',
  rationale:
    'Antigravity decision 7 B, which Cal chose on 8 December 2026, with the words "we absolutely cannot have login on every workspace, that\'s unworkable": the Worker keeps an encrypted copy of the sign-in files of the member and gives it to each Antigravity turn, so no screen asks again after the first sign-in. A Google sign-in is a personal login, so it serves every org of the member, as decision 21 says for personal logins.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    workspace: 'saved-carts',
    conversation: 'gemini-turn',
    banner: 'no-commits',
    modelChoice: 'gemini',
  },
  useCasePaths: ['user-flows/sign-in-to-google'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
