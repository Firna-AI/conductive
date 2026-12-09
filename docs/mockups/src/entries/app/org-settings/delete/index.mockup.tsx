import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../screens/orgSettingsState'

export const deleteOrg = defineScreen({
  title: 'Delete org',
  description:
    'Delete org, from the General tab: the dialog says that every cloud computer stops now, that members can no longer open the org, the date when everything is deleted, and that an admin restores it from Account settings. The app deletes everything only after 7 days, so members can push their work first. The admin types the org name to confirm. After the delete, the app opens the next org that is not deleted, else Get started. On a phone it is a sheet.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, dialog: 'delete-org' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
