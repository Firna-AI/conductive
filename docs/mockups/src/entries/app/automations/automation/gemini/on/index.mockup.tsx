import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../../screens/AutomationScreen'
import {
  automationStateSchema,
  geminiAutomation,
} from '../../../../../../screens/automationState'

export const geminiSwitchOn = defineScreen({
  title: 'Switch on',
  description:
    'Cal turned on the switch, as app/account/antigravity/turns shows. The hint is gone, and the line under the prompt still says "Runs use your Google sign-in and GitHub access." Run now started a run on Gemini 4 Neon, which starts above the failed run.',
  rationale:
    'The saved automation needs no change after the switch turns on, because the next run reads the switch at its start, from the design call of the plan on 9 December 2026.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: automationStateSchema,
  props: { ...geminiAutomation, runs: 'gemini-on', gemini: 'switch-on' },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
})
