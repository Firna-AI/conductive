import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
} from '../../../../../screens/automationState'

export const ownerLeftAutomation = defineScreen({
  title: 'Moved from a member who left',
  description:
    'Lena Park created this automation and then left Acme. The automation moved, turned off, to Cal, the admin who got the workspaces of Lena. A notice tells Cal that it moved and stays off until Cal turns it on. It stays off, because its runs now use the logins of Cal. Cal now owns it, so Cal can change it, turn it on, use Run now, and delete it. Its runs stay in the list.',
  relatedDocs: [],
  propSchema: automationStateSchema,
  props: { ...ownerAutomation, automation: 'copy-review', runs: 'owner-left' },
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
})
