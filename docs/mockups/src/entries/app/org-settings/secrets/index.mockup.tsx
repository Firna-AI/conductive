import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../screens/orgSettingsState'

export const secrets = defineScreen({
  title: 'Secrets',
  description:
    'The Secrets tab of Acme, as Cal, an admin, sees it. Each row shows the name of a secret, what it is for, who added it, and the record of its last reveal, such as "Revealed by you, 2 days ago". The value shows as dots. The workspace tools give an agent the name of a secret and its variable name, never the value. Each row has the switch for all agents, Reveal, Replace, and Delete. A note under the list says what the mark for all agents does. The last line says when to use the environment variables of the Cloud computer tab instead, and links to that tab. An env var reaches every cloud computer at each start, and a secret reaches a cloud computer only for a run that a grant allows. Add secret opens the form under the list.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'secrets' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
})
