import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountAgents, accountSchema } from '../../../../screens/accountState'

export const accountGoogleSignIn = defineScreen({
  title: 'Sign in to Google',
  description:
    'Cal pressed Sign in to Google in the Antigravity section of the Agents tab. A sign-in computer starts for him: under the row Google account, a spinner says "Starting a cloud computer for the sign-in", a hint says that this can take about a minute, and Cancel ends it. The row shows no action while the sign-in runs. The other states of the sign-in are variants. A done sign-in shows the Google account in the row, as app/account/agents shows.',
  rationale:
    'Antigravity decision 8 C, which Cal chose on 8 December 2026: Account settings starts the one Google sign-in in a sign-in computer, a short-lived cloud computer that runs only the sign-in, because Account settings has no workspace. The start can take about a minute, so the words say so. A design call of the mockups on 8 December 2026: the steps open under the row, where the Connect form of an agent opens, and they follow the ChatGPT sign-in of Codex: the wait, the link, the problem, and Cancel.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: accountSchema,
  props: { ...accountAgents, antigravity: 'starting' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'code',
      title: 'Code',
      description:
        "The sign-in computer is ready. The text links to Google's sign-in page, where Cal signs in, and the field takes the code from Google's page, with Sign in, then Cancel. Sign in leads to the done sign-in in app/account/agents.",
      rationale:
        "The design of the Antigravity plan: the Worker sends the address of Google's sign-in page only to the browser of Cal, and the code only back to the sign-in computer. Neither goes into a log.",
      props: { antigravity: 'code' },
    },
    {
      slug: 'failed',
      title: 'Failed',
      description:
        'The sign-in computer did not start. The rose line says "The cloud computer for the sign-in didn\'t start.", with Cancel and Try again, which starts a new sign-in computer.',
      rationale:
        'An error names what failed and gives one recovery action. The cause comes from the Worker, as the causes of the ChatGPT sign-in do.',
      props: { antigravity: 'failed' },
    },
    {
      slug: 'timed-out',
      title: 'Link expired',
      description:
        'Cal did not paste a code within 15 minutes, so the sign-in computer ended. The line says "The sign-in link expired after 15 minutes.", after a timer icon, with Cancel and Try again.',
      rationale:
        'The design of the Antigravity plan: the Worker deletes a sign-in computer at the end of the sign-in, at Cancel, and after 15 minutes, because an unused computer costs money.',
      props: { antigravity: 'timed-out' },
    },
  ],
})
