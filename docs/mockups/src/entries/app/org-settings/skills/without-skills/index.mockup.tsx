import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgSkillsWithout = defineScreen({
  title: 'Repository without skills',
  description:
    'Cal saved acme/agent-skills before anyone added a skill to it. In place of the list, a notice says "acme/agent-skills has no skills yet", and that agents use each folder with a SKILL.md file in the skills folder of the repository, or at its top level. The file and folder names show as code. "Yet" keeps a positive frame for a repository that is still new. Save still stores the value, because the app does not refuse a value at Save, and the notice warns instead. The trust switch under the field is off.',
  relatedDocs: [],
  movedFrom: 'app/org-settings/cloud-computer/skills/without-skills',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', skills: 'without-skills' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
