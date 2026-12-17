import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgAgentsConnected = defineScreen({
  title: 'Both agents connected',
  description:
    'Connect of the Codex form on API key leads here. Claude runs on the gateway of Acme, and Codex on an API key of Acme. Each row says Connected, with Replace and Remove, and each login has its own switch "Use for every member", off. A new switch starts off, so members with a login of their own keep using it until an admin turns the switch on. The Codex row says API key, and Claude names its host under its row.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'agents', orgLogins: 'both' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
