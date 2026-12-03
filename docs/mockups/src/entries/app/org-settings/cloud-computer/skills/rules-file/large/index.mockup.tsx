import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../../../screens/orgSettingsState'

export const computerSkillsRulesLarge = defineScreen({
  title: 'Rules file over 32 KB',
  description:
    'Cal saved global/AGENTS.md after it grew past 32 KB. Under the trust switch, a notice with a file warning says "global/AGENTS.md is over 32 KB", and that agents still follow all of it, but it takes up context in every session. The field keeps the path, and Save repository is off.',
  rationale:
    'The user chose option A of decision 3 of the skills rules file plan on 28 November 2026, with the change "no limit, but warn on larger file": Conductive sets no limit of its own, a file over 32 KiB still loads, and the section warns. The lookup reads the size from the file tree. 32 KiB is the default limit of Codex for its rules files, from the design of that plan, and the words say 32 KB, as the app writes sizes. The notice is neutral with a warning icon, because the file loads and nothing failed, and the danger tone of the app means a failure. It reads the same for a member and in a suspended org, because it names no action of an admin.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer', skillsRules: 'large' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
