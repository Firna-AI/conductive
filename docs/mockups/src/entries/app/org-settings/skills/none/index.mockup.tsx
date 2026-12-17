import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgSkillsNone = defineScreen({
  title: 'No skills repository',
  description:
    'Cal opens the tab before an admin of Acme chose a skills repository, as every org starts. The Skills section has an empty Repository field with the placeholder owner/repository, and Save repository is off until the field changes. The description says that agents in every workspace use the skills of the repository and get its updates within minutes. It also says that the repository must be public, because the cloud computer copies it with no GitHub token. The hint says that changes apply at the next start or resume of each cloud computer. No repository is saved, so the section lists no skills. It has no Rules file field and no trust switch until the field names a repository, because the path and the trust belong to one repository.',
  relatedDocs: [],
  movedFrom: 'app/org-settings/cloud-computer/skills',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', skills: 'none' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
