import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgSkillsPastedLink = defineScreen({
  title: 'Link pasted from GitHub',
  description:
    'Cal pasted https://github.com/acme/agent-skills into the empty field, and Save repository is on. The field takes a link, because people copy links from GitHub. Save repository stores the repository as acme/agent-skills, as app/org-settings/cloud-computer shows, so the read-only view shows one form. The link names a repository, so the empty Rules file field shows under the field, and the trust switch under them, off, and its hint starts with "A new repository starts untrusted." Cal can type a path and turn the switch on before Save. The link is not saved yet, so the section lists no skills, and the Rules file field suggests no file.',
  relatedDocs: [],
  movedFrom: 'app/org-settings/cloud-computer/skills/pasted-link',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'skills', skills: 'pasted-link' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
