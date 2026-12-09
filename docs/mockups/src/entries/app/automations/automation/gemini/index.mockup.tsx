import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../screens/AutomationScreen'
import {
  automationStateSchema,
  geminiAutomation,
} from '../../../../../screens/automationState'

export const geminiAutomationScreen = defineScreen({
  title: 'Gemini model',
  description:
    'Morning summary of Cal, which runs on weekdays at 09:00, now with Gemini 4 Neon High in the model picker of its prompt. Under the box, one line says "Runs use your Google sign-in and GitHub access." A hint with the warning icon follows: "To run Gemini models, turn on “Let turns that no person typed use your Google sign-in” in Agents." Agents links to the Agents tab of the account, where the switch is off. The Runs list starts with the run of 09:00 today, Failed, with the cause "“Let turns that no person typed use your Google sign-in” is off in your account." and Turn it on, which opens the same tab. Two older runs on Claude follow. A phone shows the Automation tab with the hint. The other states of the page are child pages, so this page shows only its canonical screen.',
  rationale:
    'Antigravity decision 10 D, which Cal chose on 9 December 2026: automations can run Gemini models, while the switch "Let turns that no person typed use your Google sign-in" of the owner is on. It starts off. A design call of the plan on 9 December 2026: an automation with a Gemini model saves while the switch is off, and its form shows a hint, so the automation works as soon as the owner turns the switch on. Its run fails at the start with a cause that names the switch, as a run of an owner without a login fails, so it has no workspace. A design call of the mockups on 9 December 2026: the hint and the cause name the switch by its label, and link to the Agents tab, as the cause of a missing Claude login links to Connect Claude. Antigravity has no org login, so the line names the Google sign-in of the owner.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: automationStateSchema,
  props: geminiAutomation,
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
})
