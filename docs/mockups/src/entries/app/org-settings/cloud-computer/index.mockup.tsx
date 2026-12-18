import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../screens/orgSettingsState'

export const cloudComputer = defineScreen({
  title: 'Cloud computer',
  description:
    'The shared cloud computer of the org, which every workspace starts from: the last build with its history, the install script, the startup script, and the environment variables. The startup script says that it runs in the cloud computer of each workspace when it starts or resumes, unless its programs still run, because a stop of some cloud computers keeps the running programs in memory. Each variable has a Secret switch, and a note under the list says what the mark does, that changes reach programs that start after the next start or resume, and that programs that kept running keep their old values. Values are write-only, so a secret never reaches the browser.',
  relatedDocs: [],
  movedFrom: 'app/repository-settings',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
