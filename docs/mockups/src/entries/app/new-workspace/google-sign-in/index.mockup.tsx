import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../screens/NewWorkspaceScreen'

export const newWorkspaceGoogleSignIn = defineScreen({
  title: 'Google sign-in',
  description:
    'Cal wrote the task of a new workspace of Acme and picked Gemini 4 Neon High, but he has no Google sign-in. The notice of a missing login shows over the composer: "Sign in to Google to use Gemini 4 Neon", with the words that Antigravity runs on his Google AI Pro or Ultra plan and that he signs in once, for all his workspaces. Send is off, so no workspace starts yet. Sign in to Google starts a sign-in computer, and the steps of the sign-in take the place of the notice, while the task stays in the composer. The variants show the steps.',
  rationale:
    'Antigravity decision 6, a design call of the plan on 8 December 2026 after Antigravity decision 8 C: no message waits for a sign-in, so a person without a Google sign-in who picks a Gemini model sees the notice of a missing login, and Send stays off, as for every agent. In New workspace the notice offers Sign in to Google through a sign-in computer, from Antigravity decision 8 C, which Cal chose on 8 December 2026, because no workspace and no cloud computer of a workspace exist yet. A design call of the mockups on 8 December 2026: the sign-in runs in place of the notice, and does not open the account as Connect Claude does, so the task and the page stay as they are.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, google: 'start' },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'starting',
      title: 'Sign-in computer starts',
      description:
        'Cal pressed Sign in to Google. The card says "Starting a cloud computer for the sign-in" with a spinner, and a hint says that this can take about a minute. Cancel ends the sign-in computer and shows the notice again. Send stays off.',
      rationale:
        'The design of the Antigravity plan: a sign-in computer starts from the software image of the app, on the provider account of the open org, with no env var, no token, and no repository. Each start downloads Antigravity, so the words say that the start can take about a minute.',
      props: { google: 'starting' },
    },
    {
      slug: 'code',
      title: 'Code',
      description:
        "The sign-in computer is ready. The card links to Google's sign-in page, where Cal signs in, and it has the field of the code from Google's page, with Sign in, then Cancel.",
      props: { google: 'code' },
    },
    {
      slug: 'timed-out',
      title: 'Link expired',
      description:
        'Cal did not paste a code within 15 minutes, so the sign-in computer ended. The card says "The sign-in link expired after 15 minutes.", with Cancel and Try again, which starts a new sign-in computer. The task stays in the composer.',
      rationale:
        'The design of the Antigravity plan: a sign-in computer lives at most 15 minutes, because an unused computer costs money.',
      props: { google: 'timed-out' },
    },
    {
      slug: 'done',
      title: 'Signed in',
      description:
        'Google accepted the code. The card says "Signed in to Google" and names cal.moore@gmail.com, and Send turns on. Send creates the workspace, whose first turn runs on Gemini 4 Neon High with no notice, as app/google-sign-in/second-workspace shows.',
      rationale:
        'Antigravity decision 7 B, which Cal chose on 8 December 2026: the Worker keeps the one sign-in, so the new workspace and every later workspace run Gemini models on it.',
      props: { google: 'done' },
    },
  ],
})
