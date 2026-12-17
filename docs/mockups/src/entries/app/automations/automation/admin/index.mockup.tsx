import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
} from '../../../../../screens/automationState'

export const adminAutomation = defineScreen({
  title: 'Seen by an admin',
  description:
    "Cal, an admin, reads Priya's weekly automation, which uses a Codex model. Turn off and Delete are the only actions, because the runs use the logins of Priya. Under the prompt, a read-only line says that runs can use VERCEL_TOKEN with no question. The automation has no pull request trigger, so no hint shows.",
  relatedDocs: [],
  propSchema: automationStateSchema,
  props: {
    ...ownerAutomation,
    automation: 'dependency-updates',
    runs: 'weekly',
  },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
})
