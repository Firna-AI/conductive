import { defineScreen } from '@mokly/mokly'
import {
  AutomationsScreen,
  automationsSchema,
} from '../../../screens/AutomationsScreen'

export const automations = defineScreen({
  title: 'Automations',
  description:
    'The automations of Acme, which the Automations link below New workspace opens. Every member sees every automation, so the list holds the automations of all members. Each row shows the name, the repository, the triggers, the state and the time of the last run, the person whose logins the runs use, and whether the automation is active. New automation opens an empty automation.',
  relatedDocs: [],
  propSchema: automationsSchema,
  props: { list: 'automations', org: 'active' },
  useCasePaths: ['user-flows/create-automation'],
  render: (props, context) => (
    <AutomationsScreen state={props} viewport={context.viewport} />
  ),
})
