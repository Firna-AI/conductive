import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const addVariable = defineScreen({
  title: 'Add variable',
  description:
    'An admin chose Add variable. The form under the list asks for the name and the value, and its Secret switch is on at the start, so a value that nobody marked stays hidden. The value is write-only, also when it is not secret. Save variable adds the variable and closes the form. The note above the form says that the app hides secret values in agent output and start logs, and that changes reach programs that start after the next start or resume, while programs that kept running keep their old values. The note names the programs, because a stop of some cloud computers keeps the running programs.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer', envForm: 'add' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
