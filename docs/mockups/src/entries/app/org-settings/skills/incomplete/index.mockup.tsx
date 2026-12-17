import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgSkillsIncomplete = defineScreen({
  title: 'List that can be incomplete',
  description:
    'acme/agent-skills is so large that GitHub cut its file tree short. "7 skills" heads the skills that the cut tree holds, in name order. A note under the list says that the repository is too large to list in full, and that agents still get all of its skills. A cut tree with no skill in it shows only the note, because its skills can lie after the cut.',
  relatedDocs: [],
  movedFrom: 'app/org-settings/cloud-computer/skills/incomplete',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', skills: 'incomplete' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
