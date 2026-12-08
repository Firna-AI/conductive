import { defineScreen } from '@mokly/mokly'
import {
  emptyDialog,
  NewWorkspaceDialogScreen,
  newWorkspaceDialogSchema,
} from '../../../../../screens/NewWorkspaceDialogScreen'

export const newWorkspaceDialogGoogleSignIn = defineScreen({
  title: 'Google sign-in',
  description:
    'The task is written, and Cal picked Gemini 4 Neon High, but he has no Google sign-in. The notice above the footer says "Sign in to Google to use Gemini 4 Neon", with Sign in to Google, and Create is off. Sign in to Google starts a sign-in computer, and its steps take the place of the notice in the dialog, so the dialog stays open with the task. The variant shows the code step. A phone opens the page, as app/new-workspace/google-sign-in shows.',
  rationale:
    'The dialog shows the notices of the page. Antigravity decision 6, a design call of the plan on 8 December 2026 after Antigravity decision 8 C: the notice of a missing Google sign-in offers Sign in to Google through a sign-in computer, and Send stays off. A design call of the mockups on 8 December 2026: the sign-in runs in the dialog, because an action that opens another page closes the dialog first, and the sign-in needs no other page.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: newWorkspaceDialogSchema,
  props: { ...emptyDialog, draft: 'message', google: 'start' },
  render: (props, context) => (
    <NewWorkspaceDialogScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'code',
      title: 'Code',
      description:
        "The sign-in computer is ready. The card in the dialog links to Google's sign-in page and has the field of the code, with Sign in, then Cancel. Create stays off until the sign-in is done.",
      props: { google: 'code' },
    },
  ],
})
