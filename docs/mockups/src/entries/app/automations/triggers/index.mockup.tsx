import { defineScreen } from '@mokly/mokly'
import { AutomationScreen } from '../../../../screens/AutomationScreen'
import {
  ownerAutomation,
  automationStateSchema,
} from '../../../../screens/automationState'

export const triggers = defineScreen({
  title: 'Add trigger',
  description:
    'Cal names a new automation Morning summary and writes its prompt. Add trigger opens one menu with two groups: Scheduled, with Hourly, Daily, Weekdays, Weekly, and Custom (cron), and GitHub, with PR opened, PR pushed, and PR merged. The groups are labels in one flat menu, because the menus of the app have no submenus. A phone shows the menu in a sheet.',
  relatedDocs: [],
  propSchema: automationStateSchema,
  props: {
    ...ownerAutomation,
    automation: 'morning-draft',
    triggers: 'menu',
    runs: 'none',
  },
  useCasePaths: ['user-flows/create-automation'],
  render: (props, context) => (
    <AutomationScreen state={props} viewport={context.viewport} />
  ),
})
