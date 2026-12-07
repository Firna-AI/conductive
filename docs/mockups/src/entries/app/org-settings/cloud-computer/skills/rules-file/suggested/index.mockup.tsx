import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../../../screens/orgSettingsState'

/** Why the lookup suggests a path, and only this one. */
const decision =
  'The user chose option C of decision 2 of the skills rules file plan on 28 November 2026: the lookup only suggests global/AGENTS.md, and nothing loads until an admin saves a path. So no agent of the org changes without the choice of an admin, and Firna-AI/skills, which keeps its rules in that file, still needs only one Save. The lookup never suggests a root AGENTS.md or CLAUDE.md, from the design of that plan, because a root file of a skills repository usually holds the rules for work on that repository.'

/** Why the suggestion is a quiet line with one action. */
const suggestion =
  'The suggestion is a line under the hint with one action, not a notice, because it shows at each load while the field is empty, and an org that does not want the file has no way to dismiss it. A member and everyone in a suspended org see no suggestion, because only an admin can act on it, and nothing loads from it. It belongs to the saved repository, so another repository in the field hides it until Save.'

export const computerSkillsRulesSuggested = defineScreen({
  title: 'Suggested rules file',
  description:
    'Acme saved acme/agent-skills, and no admin chose a rules file yet, as each repository starts. The lookup found global/AGENTS.md in it. The Rules file field is empty, with the placeholder path/to/AGENTS.md, and under its hint the line "The repository has global/AGENTS.md." ends with Use this file. Nothing is saved, so Save repository is off.',
  rationale: `${decision} ${suggestion}`,
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer', skillsRules: 'suggested' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'filled',
      title: 'Suggestion used, not saved',
      description:
        'Cal pressed Use this file. The field holds global/AGENTS.md, the line of the suggestion is gone, and Save repository is on. Nothing changes until Save.',
      rationale:
        'Use this file only fills the field, from the design of the skills rules file plan, so the admin reads the path before it reaches the cloud computers. They get it after Save, at the next start or resume of each one. The Repository field, the Rules file field, and the trust switch form one draft, and Save repository saves them together. It keeps its name, because the rules file is part of the repository, as the trust choice is.',
      props: { skillsRules: 'filled' },
    },
  ],
})
