import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const scriptChanged = defineScreen({
  title: 'Install script changed',
  description:
    'The user saved a changed install script. A notice under the script asks for a build, because the script runs only at a build. Workspaces keep the current build until then. A change of the repositories gets its own notice, as app/org-settings/cloud-computer/repositories-changed shows.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer', script: 'changed' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
