import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../../../screens/orgSettingsState'

/** Why the notice shows, where it sits, and why Save still stores the path. */
const notice =
  'The design of the skills rules file plan: the lookup shows whether the saved path names a file of the file tree, and a missing file gives a notice. Save still stores the path, because a refusal at Save is a new rejection, and the user did not ask for one. The runner loads no rules from a path that the copy does not hold, so the notice says that agents get no rules from it. The notice comes first among the results of the lookup, under the controls, because it belongs to the saved path, as the list belongs to the saved repository, and its title names that path. It is neutral, because the lookup worked and only the value needs a change, as the notice of a repository that GitHub does not find is.'

export const computerSkillsRulesNotFound = defineScreen({
  title: 'Rules file not found',
  description:
    'Cal saved global/AGENT.md, with a typo. The field keeps the saved path, and Save repository is off. Under the trust switch, a notice with a crossed-out file says "global/AGENT.md was not found", that the repository has no file at this path, so agents get no rules from it, and that Cal can check the path, then save. The 12 skills follow it.',
  rationale: notice,
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer', skillsRules: 'not-found' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'member',
      title: 'Rules file not found, seen by a member',
      description:
        'Priya, a member who is not an admin, sees "Rules file: global/AGENT.md" among the read-only rows, and the same notice, which says that an admin can check the path.',
      rationale:
        'Only an admin changes the path, as for the repository. The lookup runs for each viewer, so a member whose agents get no rules learns why, and can tell an admin, as with the notices of the repository.',
      props: { viewer: 'member' },
    },
    {
      slug: 'suspended',
      title: 'Rules file not found in a suspended org',
      description:
        'Cal opens the tab after the operator suspended Acme. The section shows global/AGENT.md as text, and the notice without a next step.',
      rationale:
        'Nobody can change a suspended org, also not an admin, so the notice names no action, and the notice of the org at the top of the tab says why, as for the notices of the repository.',
      props: { org: 'suspended' },
    },
  ],
})
