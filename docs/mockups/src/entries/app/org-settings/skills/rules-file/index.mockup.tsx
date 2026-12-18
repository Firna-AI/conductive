import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgSkillsRulesFile = defineScreen({
  title: 'Saved rules file',
  description:
    'Cal saved global/AGENTS.md of acme/agent-skills as its rules file. The Rules file field under the Repository field holds the path. Its hint says that agents in every workspace follow this file, and that changes apply at the next start or resume of each cloud computer. The lookup finds the file, so the section shows no notice for it. The trust switch, off, and the 12 skills follow, and Save repository is off. The trust switch comes after the field, because the rules file is plain text and loads without trust.',
  relatedDocs: [],
  movedFrom: 'app/org-settings/cloud-computer/skills/rules-file',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', skillsRules: 'saved' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
