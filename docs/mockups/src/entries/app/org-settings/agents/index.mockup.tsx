import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../screens/orgSettingsState'

export const orgAgents = defineScreen({
  title: 'Agents',
  description:
    'Cal, an admin of Acme, opens the Agents tab, which follows Cloud computer. It says that the members of Acme use these logins when they have none of their own. Claude runs on the gateway of Acme, so its row says Connected, and the line under it says "Own endpoint at llm.acme.example.com". The row has Replace and Remove. Under it, the switch "Use for every member" is off, and its hint says that members without a login of their own use the login. Codex has no org login, so its row has Connect. The tab shows no key and no full address. It has no subscription token, ChatGPT sign-in, or share switch, because a subscription is for one person. An org login stays when the admin who connected it leaves.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'agents' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
