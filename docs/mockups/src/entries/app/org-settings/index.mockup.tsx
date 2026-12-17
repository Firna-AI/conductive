import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../screens/orgSettingsState'

export const orgSettings = defineScreen({
  title: 'Org settings',
  description:
    'The settings of an org, as the Acme group of the Settings dialog, after the Account group: General, Repositories, Cloud computer, Agents, Skills, Secrets, and Members. The dialog lies over the workspace list of Acme. On a phone each tab is a screen of its own, with Settings as the way back to the list at app/settings. General holds the name, the initials that the rail shows, the colour of the tile of the open org, and Delete org. The Settings cog beside the org name opens it. A member who is not an admin sees the same tabs. No tab holds a key of a cloud computer, because the app runs every cloud computer on its own account.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: acmeSettings,
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
