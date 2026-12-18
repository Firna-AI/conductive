import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgSkillsNotFound = defineScreen({
  title: 'Repository not found',
  description:
    'Cal saved acme/agent-skils, with a typo. In place of the list, a notice says "acme/agent-skils was not found", that GitHub has no public repository with this name, and that Cal can check the name, then save. The field keeps the saved value, and Save repository is off. Save still stores the value, because the app does not refuse a value at Save, and the notice warns instead. GitHub also answers "not found" for a private repository that the viewer cannot see, so the notice speaks of a public repository. acme/agent-skils names a repository as owner/name, so the trust switch shows under the field, off.',
  relatedDocs: [],
  movedFrom: 'app/org-settings/cloud-computer/skills/not-found',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', skills: 'not-found' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
