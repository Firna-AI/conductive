import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgSkillsPrivate = defineScreen({
  title: 'Private repository',
  description:
    'Cal saved acme/agent-skills while it is private on GitHub. In place of the list, a notice with a lock says "acme/agent-skills is private", that agents get no skills from it, and that Cal can choose a public repository, then save. Agents get no skills, because the cloud computer copies the repository with no GitHub token. The field keeps the saved value, and Save repository is off. Save still stores the value, because the app does not refuse a value at Save, and the notice warns instead. The notice is neutral, because the lookup worked and only the value needs a change. The trust switch under the field is off, and its hint still applies: an untrusted repository turns off automatic commands also while it gives no skills.',
  relatedDocs: [],
  movedFrom: 'app/org-settings/cloud-computer/skills/private',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', skills: 'private' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
