import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../../screens/AutomationScreen'
import {
  automationStateSchema,
  geminiAutomation,
} from '../../../../../../screens/automationState'

export const geminiNoSignIn = defineScreen({
  title: 'No Google sign-in',
  description:
    'The same automation on Gemini 4 Neon, while Cal has no Google sign-in, such as after Sign out. The line under the prompt says "Runs use your Google sign-in and GitHub access." The hint says "To run Gemini models, sign in to Google in Agents." Agents links to the Agents tab of the account, where the row Google account offers Sign in to Google, as app/account/antigravity/none shows. The Runs list starts with the run of 09:00 today, Failed, with the cause "You aren\'t signed in to Google." and Sign in to Google, which opens the same tab. Two older runs on Claude follow. A phone shows the Automation tab with the hint.',
  rationale:
    'A design call of the plan on 9 December 2026: an owner with no Google sign-in gets this hint, because the switch "Let turns that no person typed use your Google sign-in" shows only under a sign-in, so a hint that names the switch would lead to a tab without it. The run fails at the start with a cause for the missing login, as a run of an owner without a Claude login fails, and the owner gets the one action that fixes it. A design call of the mockups on 9 December 2026: Sign in to Google of the run opens the Agents tab and starts nothing, because a sign-in starts a sign-in computer, and the member chooses to spend that cloud time there. After the sign-in, the switch starts off, so the hint of the switch follows, as app/automations/automation/gemini shows.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: automationStateSchema,
  props: {
    ...geminiAutomation,
    runs: 'gemini-no-sign-in',
    gemini: 'no-sign-in',
  },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'runs',
      title: 'Failed run',
      description:
        'The same automation on the Runs tab of a phone. The run of 09:00 today is Failed, with the cause "You aren\'t signed in to Google." and Sign in to Google. It has no workspace, so its row opens nothing.',
      props: { tab: 'runs' },
    },
  ],
})
