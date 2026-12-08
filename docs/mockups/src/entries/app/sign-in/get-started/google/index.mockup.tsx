import { defineScreen } from '@mokly/mokly'
import {
  getStartedFirstRun,
  GetStartedScreen,
  getStartedSchema,
} from '../../../../../screens/GetStartedScreen'

export const getStartedGoogle = defineScreen({
  title: 'Sign in to Google',
  description:
    'Cal created Firna, whose first build runs, and he pressed Sign in to Google under Antigravity in the agent step, which now says "3. Connect Claude, Codex, or Antigravity". A sign-in computer starts for him: under the row, a spinner says "Starting a cloud computer for the sign-in", a hint says that this can take about a minute, and Cancel ends it. The form of Claude stays closed while the sign-in runs. The other states of the sign-in are variants.',
  rationale:
    'Antigravity decision 5, a design call of the plan on 8 December 2026 after Antigravity decision 8 C: the agent step offers Sign in to Google beside Claude and Codex, the step is complete when any login serves the person, also a Google sign-in, and the step title names the three agents. Antigravity decision 8 C, which Cal chose on 8 December 2026: Get started starts the one Google sign-in in a sign-in computer, a short-lived cloud computer that runs only the sign-in, because no workspace exists yet. A design call of the mockups on 8 December 2026: the steps open under the row of Antigravity, where the Connect form of an agent opens, so the step keeps one form open at a time.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: getStartedSchema,
  props: { ...getStartedFirstRun, step: 'done', google: 'starting' },
  render: (props, context) => (
    <GetStartedScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'code',
      title: 'Code',
      description:
        "The sign-in computer is ready. The row links to Google's sign-in page, where Cal signs in, and it has the field of the code from Google's page, with Sign in, then Cancel.",
      rationale:
        "The design of the Antigravity plan: the sign-in computer runs the sign-in of Antigravity, and the Worker sends the address of Google's sign-in page only to the browser of Cal. The code goes back the same way.",
      props: { google: 'code' },
    },
    {
      slug: 'failed',
      title: 'Failed',
      description:
        'The sign-in computer did not start. The rose line says "The cloud computer for the sign-in didn\'t start.", with Cancel and Try again, which starts a new sign-in computer.',
      rationale:
        'An error names what failed and gives one recovery action. Cancel closes the steps, and Claude and Codex stay a way to finish the step.',
      props: { google: 'failed' },
    },
    {
      slug: 'timed-out',
      title: 'Link expired',
      description:
        'Cal left the link open for 15 minutes without a code, so the sign-in computer ended. The line says "The sign-in link expired after 15 minutes.", with Cancel and Try again.',
      rationale:
        'The design of the Antigravity plan: a sign-in computer lives at most 15 minutes, the life of a ChatGPT device code, because an unused computer costs money. The words name the link, which is what Cal sees expire.',
      props: { google: 'timed-out' },
    },
    {
      slug: 'done',
      title: 'Signed in',
      description:
        'Google accepted the code. The row of Antigravity says Signed in, with the Google account cal.moore@gmail.com, and the step says Connected. Every step is done, so the finish says that the cloud computer of Firna is still being prepared, with Open Firna.',
      rationale:
        'Antigravity decision 5: a Google sign-in completes the agent step, as a login of Claude or Codex does. Get started shows no Sign out, as it shows no Remove for a connected agent. Account settings has both.',
      props: { google: 'signed-in' },
    },
  ],
})
