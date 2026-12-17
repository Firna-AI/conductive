import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../../screens/orgSettingsState'

export const orgSkillsRulesLarge = defineScreen({
  title: 'Rules file over 32 KB',
  description:
    'Cal saved global/AGENTS.md after it grew past 32 KB. Under the trust switch, a notice with a file warning says "global/AGENTS.md is over 32 KB", and that agents still follow all of it, but it takes up context in every session. 32 KB is the default limit of Codex for its rules files. The notice is neutral with a warning icon, because the file loads and nothing failed. The field keeps the path, and Save repository is off.',
  relatedDocs: [],
  movedFrom: 'app/org-settings/cloud-computer/skills/rules-file/large',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', skillsRules: 'large' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
