import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
} from '../../../../../screens/automationState'

export const turnedOffAutomation = defineScreen({
  title: 'Turned off after failed runs',
  description:
    "Cal's hourly automation Triage new errors, after its last three runs failed because Cal's Claude login is not connected. The automation is off, and a notice says why and what to do. A failed check, a failed start, and a failed first turn each count, and a finished first turn resets the count. The Runs list shows the three failed runs at the top, each with its cause and Connect Claude. Cal can fix the login, turn the automation on, use Run now, or delete it.",
  relatedDocs: [],
  propSchema: automationStateSchema,
  props: { ...ownerAutomation, automation: 'error-triage', runs: 'turned-off' },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
})
