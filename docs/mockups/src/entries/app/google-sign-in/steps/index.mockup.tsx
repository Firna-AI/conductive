import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const googleSignInSteps = defineScreen({
  title: 'Steps of the sign-in',
  description:
    'Cal pressed Sign in to Google in the new session. The cloud computer of the workspace starts the sign-in of Antigravity for him and gets the address of Google\'s sign-in page. Until the address comes, the card says "Getting the sign-in link" with a spinner. Send stays off. The variants show the link and the field of the code, a wrong code, a failure, and the done sign-in.',
  rationale:
    "The design of the Antigravity plan: the runner starts the sign-in of Antigravity in a Google profile folder, reads the address of Google's sign-in page from its output, and the Worker sends the address only to the browser of that member. The member pastes the code from Google's page into the card, and the Worker sends it to the runner. After the sign-in, the runner sends the sign-in files to the Worker, which keeps them encrypted for the member, and removes the folder. The card shows each step in its own place, so the draft in the composer stays.",
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    tab: 'new-session',
    modelChoice: 'gemini',
    googleSignIn: 'address',
  },
  useCasePaths: ['user-flows/sign-in-to-google'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'code',
      title: 'Code',
      description:
        "The address came. The card links to Google's sign-in page, where Cal signs in, and it has the field for the code from Google's page, with Sign in.",
      rationale:
        "The address of Google's sign-in page and the code go only between the browser of the member and the cloud computer, and the chat history never holds them, because each gives access to the Google account. So the card sits over the composer, and not in the transcript that every member reads. The card links to Google's page by name, because its address is long and only Google's page matters to the member.",
      props: { googleSignIn: 'code' },
      useCasePaths: ['user-flows/sign-in-to-google'],
    },
    {
      slug: 'wrong-code',
      title: 'Wrong code',
      description:
        "Cal pasted a code, and Google didn't accept it. The field keeps the code, with a rose border, and the words under it say \"Google didn't accept this code. Paste it again from Google's page.\" The link to Google's sign-in page and Sign in stay.",
      rationale:
        "An error names what failed and gives one recovery action. A copy that missed a character is the likely cause, and Google's page still shows the code, so the words send Cal back to that page.",
      props: { googleSignIn: 'wrong-code' },
    },
    {
      slug: 'failed',
      title: 'Failed',
      description:
        'The sign-in did not start. The rose line says "Antigravity didn\'t install in the cloud computer.", with Try again. A sign-in in a workspace has no Cancel: another model closes the card.',
      rationale:
        'An error names what failed and gives one recovery action. The design of the Antigravity plan: the first Antigravity start in a cloud computer downloads the pinned program and checks its digest, and a failed download fails with a cause.',
      props: { googleSignIn: 'failed' },
    },
    {
      slug: 'done',
      title: 'Done',
      description:
        'Google accepted the code. The card says "Signed in to Google", with a green check, and "You signed in as cal.moore@gmail.com. Gemini models now run in all your workspaces." It stays until the next message, and Send turns on. The Agents tab of the account shows the sign-in, as app/account/agents shows.',
      rationale:
        'Antigravity decision 7 B, which Cal chose on 8 December 2026: the Worker keeps the sign-in for the member, and each later Antigravity turn of Cal in any workspace runs on it, as app/google-sign-in/second-workspace shows. So the words name the Google account and every workspace.',
      props: { googleSignIn: 'done' },
      useCasePaths: ['user-flows/sign-in-to-google'],
    },
  ],
})
