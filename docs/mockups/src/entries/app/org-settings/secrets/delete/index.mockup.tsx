import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const deleteSecret = defineScreen({
  title: 'Delete a secret',
  description:
    'Cal, an admin, chose Delete on VERCEL_TOKEN. The dialog asks first: agents can no longer use the secret, and its approvals end in every workspace. It asks, because the value of a deleted secret cannot come back. On a phone it is a sheet.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'secrets', dialog: 'delete-secret' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
