import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../screens/orgSettingsState'

export const orgColour = defineScreen({
  title: 'Org colour',
  description:
    'An admin picked Green for Acme in the Colour section of the General tab. The tile of Acme in the rail now shows its initials and its outline in green while Acme is open. The tiles of the other orgs stay grey, so the colour still marks which org is open. An org without a colour stays blue. Each colour has its own ink for light and dark, with a contrast of 4.5:1 or more on the tile. Each swatch is a radio button, and a choice saves at once, without Save.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, color: 'green' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
