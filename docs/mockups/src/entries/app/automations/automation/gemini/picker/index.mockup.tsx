import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../../screens/AutomationScreen'
import {
  automationStateSchema,
  geminiAutomation,
} from '../../../../../../screens/automationState'

export const geminiPicker = defineScreen({
  title: 'Gemini models in the picker',
  description:
    'Before the change, just after its first save, the automation runs on Opus 5.5 High and has no runs yet. Cal opens the model picker, then All models: the Claude models, the Codex models, then the Gemini models of Antigravity, as in each other model picker. On a computer, the submenu stands beside the menu. A phone shows the list in place of the menu, with Back at its top.',
  rationale:
    'Antigravity decision 10 D: the automation picker offers the Gemini models again, so the picker of an automation lists every model, as the composer does. A pick of a Gemini model then shows the hint while the switch is off.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: automationStateSchema,
  props: {
    ...geminiAutomation,
    runs: 'none',
    gemini: 'none',
    modelMenu: 'all-models',
  },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
})
