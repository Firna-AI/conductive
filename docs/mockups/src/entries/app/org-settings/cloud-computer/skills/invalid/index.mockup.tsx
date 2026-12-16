import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../../screens/orgSettingsState'

export const computerSkillsInvalid = defineScreen({
  title: 'Value that names no repository',
  description:
    'Cal saved agent-skills, without its owner. Save stored the text as typed. In place of the list, a notice says "agent-skills was not found", that GitHub has no public repository with this name, and that Cal can check the name, then save. The section has no trust switch, because the text names no repository to trust, and a switch that shows off would claim a restriction that does not apply. Save repository is off.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer', skills: 'invalid' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
