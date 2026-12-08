import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const googleSignInSteps = defineScreen({
  title: 'Steps of the sign-in',
  description:
    'Just after Cal picked Gemini 4 Neon High in the new session, the cloud computer starts the sign-in of Antigravity for him and gets the address of Google\'s sign-in page. Until the address comes, the card says "Getting the sign-in link" with a spinner. Then it shows the link and the field of the code, as app/google-sign-in shows.',
  rationale:
    "The design of the Antigravity plan: the runner starts the sign-in of Antigravity in the Google profile folder of the member, reads the address of Google's sign-in page from its output, and the Worker sends the address only to the browser of that member. The member pastes the code from Google's page into the card, and the Worker sends it to the runner. The card shows each step in its own place, so the composer below it keeps working.",
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    tab: 'new-session',
    modelChoice: 'gemini',
    googleSignIn: 'address',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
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
      slug: 'done',
      title: 'Done',
      description:
        'Google accepted the code. The card says "Signed in to Google", with a green check, and "Gemini models now run in this workspace." It stays until the next message. Each later session of Cal in this workspace runs on this sign-in, and the Agents tab of his account lists the workspace, as app/account/antigravity shows.',
      rationale:
        'The Worker keeps a record of each sign-in of a member in a workspace, with its state and its time and no secret, so the composer, the default login, and the Agents tab read it. Each member signs in for each workspace, and two members never share a Google profile folder.',
      props: { googleSignIn: 'done' },
    },
  ],
})
