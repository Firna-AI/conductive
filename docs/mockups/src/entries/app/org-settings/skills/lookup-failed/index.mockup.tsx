import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgSkillsLookupFailed = defineScreen({
  title: 'List that did not load',
  description:
    'GitHub is not available when Cal opens the tab. In place of the list, the notice of data that did not load says "The list of skills did not load" and that GitHub is not available right now, with Try again. The field keeps acme/agent-skills, and Save repository is off. A member sees the same notice, because anyone can load the section again.',
  relatedDocs: [],
  movedFrom: 'app/org-settings/cloud-computer/skills/lookup-failed',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', skills: 'lookup-failed' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
