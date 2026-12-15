import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../../screens/orgSettingsState'

/** The decisions that give the rules file, and what it does. */
const decisions =
  'The user chose option C of decision 2 of the skills rules file plan on 28 November 2026: an optional path field, which the lookup only suggests, and nothing loads until an admin saves a path, so no agent of the org changes without the choice of an admin. It replaces decision 3 A of the org skills repository plan, which loaded no rules file. The user chose option B of decision 1 of that plan on the same day: the runner gives the file to Claude and to Codex as their own rules file, so the agents follow it in every session, from the same commit of the copy as the skills. So the hint says that agents in every workspace follow the file.'

/** Where the field sits, who changes it, and when a change applies. */
const field =
  'The field sits directly under the Repository field, because its path names a file of that repository, as the design of that plan says. The trust switch follows it, because the file holds plain text and loads without trust. A changed path applies at the next start or resume of each cloud computer, as a changed repository does, so the hint says when. Only an admin changes the path, as for the repository, so a member and everyone in a suspended org read it as text, as app/org-settings/cloud-computer/member and app/orgs/suspended/settings/cloud-computer show.'

export const computerSkillsRulesFile = defineScreen({
  title: 'Saved rules file',
  description:
    'Cal saved global/AGENTS.md of acme/agent-skills as its rules file. The Rules file field under the Repository field holds the path. Its hint says that agents in every workspace follow this file, and that changes apply at the next start or resume of each cloud computer. The lookup finds the file, so the section shows no notice for it. The trust switch, off, and the 12 skills follow, and Save repository is off.',
  rationale: `${decisions} ${field} The field shows only while the Repository field names a repository, as the trust switch does, because a path belongs to one repository. A change of the repository clears it, as app/org-settings/cloud-computer/skills/trust/replaced shows. The other states of the field are child pages, so this page shows only its canonical screen.`,
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer', skillsRules: 'saved' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
