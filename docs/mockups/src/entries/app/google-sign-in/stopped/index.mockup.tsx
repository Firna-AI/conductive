import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const googleSignInStopped = defineScreen({
  title: 'Cloud computer stopped',
  description:
    'Cal picked Gemini 4 Neon High in the new session and left the tab, and the sandbox stopped after its stop time. The notice of the Google sign-in stays over the stopped bar, and its words add "Sign in to Google also starts the cloud computer." The bar keeps Resume. A press on Sign in to Google starts the sandbox and the sign-in, as the variant shows.',
  rationale:
    'A design call of the plan on 8 December 2026: the sign-in of a workspace offers a Sign in action, and when the cloud computer does not run, that action starts it, because the sign-in runs in that cloud computer. A pick of a Gemini model alone starts nothing, so the member chooses to spend the cloud time. A design call of the mockups on 8 December 2026: the notice says that the action starts the cloud computer, because the press does more than Resume, and the notice stays over the bar, so a stop never hides the sign-in that the model needs.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    sandbox: 'stopped',
    tab: 'new-session',
    modelChoice: 'gemini',
    googleSignIn: 'start',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'starting',
      title: 'After Sign in to Google',
      description:
        'Cal pressed Sign in to Google. The header says Starting, and the chat shows the start of the sandbox and the composer again, as after Resume. The card says "Getting the sign-in link" until the sandbox runs and gives the address of Google\'s sign-in page.',
      rationale:
        'The press asks for the same resume as Resume, so the header shows Starting at once, as the stop and resume rules say for a Resume that a tab asks for. The card then waits for the address, as in a running cloud computer.',
      props: { sandbox: 'starting', googleSignIn: 'address' },
    },
  ],
})
