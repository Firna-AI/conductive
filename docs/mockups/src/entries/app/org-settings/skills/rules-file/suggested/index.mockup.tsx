import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../../screens/orgSettingsState'

export const orgSkillsRulesSuggested = defineScreen({
  title: 'Suggested rules file',
  description:
    'Acme saved acme/agent-skills, and no admin chose a rules file yet, as each repository starts. The lookup found global/AGENTS.md in it. The Rules file field is empty, with the placeholder path/to/AGENTS.md, and under its hint the line "The repository has global/AGENTS.md." ends with Use this file. The suggestion is a line, not a notice, because it shows at each load while the field is empty, and nobody can dismiss it. The lookup never suggests a root AGENTS.md or CLAUDE.md, because such a file usually holds the rules for work on the skills repository itself. Nothing is saved, so Save repository is off.',
  relatedDocs: [],
  movedFrom: 'app/org-settings/cloud-computer/skills/rules-file/suggested',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', skillsRules: 'suggested' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'filled',
      title: 'Suggestion used, not saved',
      description:
        'Cal pressed Use this file. The field holds global/AGENTS.md, the line of the suggestion is gone, and Save repository is on. Nothing changes until Save, so Cal reads the path before it reaches the cloud computers.',
      props: { skillsRules: 'filled' },
    },
  ],
})
