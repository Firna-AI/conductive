import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../../screens/AutomationScreen'
import {
  automationStateSchema,
  geminiAutomation,
} from '../../../../../../screens/automationState'

export const geminiFailedRun = defineScreen({
  title: 'Failed run',
  description:
    'The automation Morning summary on Gemini 4 Neon, on the Runs tab of a phone. The run of 09:00 today is Failed, with the cause "“Let turns that no person typed use your Google sign-in” is off in your account." and Turn it on. It has no workspace, so its row opens nothing. A computer shows the same list in the column at the right.',
  rationale:
    'The run fails at the start, before the create, so it spends no start, and the Runs list names the real cause, as a failed check of a login does. An automation turns off after three runs in a row fail, from decision 513 B, so the cause tells the owner what to fix before that.',
  relatedDocs: ['docs/mockups/logins.md'],
  propSchema: automationStateSchema,
  props: { ...geminiAutomation, tab: 'runs' },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
})
