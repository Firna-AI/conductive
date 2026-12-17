import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const suspendedOrgSettings = defineScreen({
  title: 'Settings of a suspended org',
  description:
    'Cal, an admin of Acme, opens the settings after the operator suspended Acme. The notice of the org is at the top of every tab. The sections do not say that only an admin can change them, because the notice says why. General shows the name and the initials without fields and without Save, and Delete org is not there.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, org: 'suspended' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'repositories',
      title: 'Repositories',
      description:
        'The repositories of Acme, without Add and without Remove, also for Cal, an admin.',
      props: { tab: 'repositories' },
    },
    {
      slug: 'cloud-computer',
      title: 'Cloud computer',
      description:
        'The last build, the scripts, and the env vars of Acme, without Build computer and edit fields. No build runs while the org is suspended.',
      props: { tab: 'computer' },
    },
    {
      slug: 'skills',
      title: 'Skills',
      description:
        'The skills repository of Acme with its rules file, its trust choice, and the skills that its lookup found, without the fields, the trust switch, and Save repository, also for Cal, an admin.',
      props: { tab: 'skills' },
    },
    {
      slug: 'members',
      title: 'Members',
      description:
        'The members of Acme and their roles, without the invite, the role menus, and Remove, also for Cal, an admin.',
      props: { tab: 'members' },
    },
  ],
})
