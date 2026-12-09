import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
  type AutomationState,
} from '../../../../../screens/automationState'

/** Morning summary of Cal on Gemini 4 Neon, with his switch off. */
const geminiAutomation: AutomationState = {
  ...ownerAutomation,
  automation: 'morning-summary',
  runs: 'gemini-off',
  gemini: 'switch-off',
}

export const geminiAutomationScreen = defineScreen({
  title: 'Gemini model',
  description:
    'Morning summary of Cal, which runs on weekdays at 09:00, now with Gemini 4 Neon High in the model picker of its prompt. Under the box, one line says "Runs use your Google sign-in and GitHub access." A hint with the warning icon follows: "To run Gemini models, turn on “Let turns that no person typed use your Google sign-in” in Agents." Agents links to the Agents tab of the account, where the switch is off. The Runs list starts with the run of 09:00 today, Failed, with the cause "“Let turns that no person typed use your Google sign-in” is off in your account." and Turn it on, which opens the same tab. Two older runs on Claude follow. A phone shows the Automation tab with the hint.',
  rationale:
    'Antigravity decision 10 D, which Cal chose on 9 December 2026: automations can run Gemini models, while the switch "Let turns that no person typed use your Google sign-in" of the owner is on. It starts off. A design call of the plan on 9 December 2026: an automation with a Gemini model saves while the switch is off, and its form shows a hint, so the automation works as soon as the owner turns the switch on. Its run fails at the start with a cause that names the switch, as a run of an owner without a login fails, so it has no workspace. A design call of the mockups on 9 December 2026: the hint and the cause name the switch by its label, and link to the Agents tab, as the cause of a missing Claude login links to Connect Claude. Antigravity has no org login, so the line names the Google sign-in of the owner.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: automationStateSchema,
  props: geminiAutomation,
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'runs',
      title: 'Failed run',
      description:
        'The same automation on the Runs tab of a phone. The run of 09:00 today is Failed, with the cause "“Let turns that no person typed use your Google sign-in” is off in your account." and Turn it on. It has no workspace, so its row opens nothing. A computer shows the same list in the column at the right.',
      rationale:
        'The run fails at the start, before the create, so it spends no start, and the Runs list names the real cause, as a failed check of a login does. An automation turns off after three runs in a row fail, from decision 513 B, so the cause tells the owner what to fix before that.',
      props: { tab: 'runs' },
    },
    {
      slug: 'member',
      title: 'Seen by a member',
      description:
        'Priya reads the automation of Cal. The hint says "Runs can use Gemini models after Cal turns on “Let turns that no person typed use your Google sign-in”." with no link, and the failed run says "“Let turns that no person typed use your Google sign-in” is off in Cal\'s account." with no action. The line under the prompt says "Runs use Cal\'s Google sign-in and GitHub access."',
      rationale:
        'Only the owner can turn on the switch, because it belongs to the Google sign-in of the owner, from a design call of the plan on 9 December 2026. So another member reads who can fix it, as for a missing login of the owner.',
      props: { viewer: 'member' },
    },
    {
      slug: 'on',
      title: 'Switch on',
      description:
        'Cal turned on the switch, as app/account/antigravity/turns shows. The hint is gone, and the line under the prompt still says "Runs use your Google sign-in and GitHub access." Run now started a run on Gemini 4 Neon, which starts above the failed run.',
      rationale:
        'The saved automation needs no change after the switch turns on, because the next run reads the switch at its start, from the design call of the plan on 9 December 2026.',
      props: { runs: 'gemini-on', gemini: 'switch-on' },
    },
    {
      slug: 'picker',
      title: 'Gemini models in the picker',
      description:
        'Before the change, just after its first save, the automation runs on Opus 5.5 High and has no runs yet. Cal opens the model picker, then All models: the Claude models, the Codex models, then the Gemini models of Antigravity, as in each other model picker. On a computer, the submenu stands beside the menu. A phone shows the list in place of the menu, with Back at its top.',
      rationale:
        'Antigravity decision 10 D: the automation picker offers the Gemini models again, so the picker of an automation lists every model, as the composer does. A pick of a Gemini model then shows the hint while the switch is off.',
      props: {
        runs: 'none',
        gemini: 'none',
        modelMenu: 'all-models',
      },
    },
  ],
})
