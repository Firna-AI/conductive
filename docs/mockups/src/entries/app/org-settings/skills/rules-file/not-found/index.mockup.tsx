import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../../screens/orgSettingsState'

export const orgSkillsRulesNotFound = defineScreen({
  title: 'Rules file not found',
  description:
    'Cal saved global/AGENT.md, with a typo. The field keeps the saved path, and Save repository is off. Under the trust switch, a notice with a crossed-out file says "global/AGENT.md was not found", that the repository has no file at this path, so agents get no rules from it, and that Cal can check the path, then save. The 12 skills follow it. Save still stores the path, because the app does not refuse a value at Save, and the notice warns instead. The notice is neutral, because the lookup worked and only the value needs a change.',
  relatedDocs: [],
  movedFrom: 'app/org-settings/cloud-computer/skills/rules-file/not-found',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', skillsRules: 'not-found' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'member',
      title: 'Rules file not found, seen by a member',
      description:
        'Priya, a member who is not an admin, sees "Rules file: global/AGENT.md" among the read-only rows, and the same notice, which says that an admin can check the path. So Priya learns why her agents get no rules, and she can tell an admin.',
      props: { viewer: 'member' },
    },
    {
      slug: 'suspended',
      title: 'Rules file not found in a suspended org',
      description:
        'Cal opens the tab after the operator suspended Acme. The section shows global/AGENT.md as text, and the notice without a next step, because nobody can change a suspended org, also not an admin.',
      props: { org: 'suspended' },
    },
  ],
})
