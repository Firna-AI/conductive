import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const orgAgentsForm = defineScreen({
  title: 'Connect form',
  description:
    'Cal pressed Connect on the Codex row. The form opens under the row, with a switch of two kinds: API key and Own endpoint. The form offers no subscription token and no ChatGPT plan, because each of them is for one person. API key starts selected. The words say to paste an API key of the OpenAI account of Acme, with the link Make one on OpenAI, because the key of Acme pays for the turns of its members. The key field says that the app keeps the key encrypted and never shows it again. Cancel closes the form, and Connect saves the login of Acme.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'agents', agentForm: 'api-key' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'endpoint',
      title: 'Own endpoint',
      description:
        'Cal chose Own endpoint in the form of Codex. The form says that the endpoint must serve the OpenAI Responses API and the Codex models that the picker offers. The Endpoint field shows the example address with /v1, and its hint names where the requests go through the app. The gateway of the app sends each model request to the endpoint, so no cloud computer gets the address or the key. The API key field takes the key of the endpoint.',
      props: { agentForm: 'endpoint' },
    },
    {
      slug: 'refused',
      title: 'Endpoint refused',
      description:
        'Cal typed an address on http://localhost. The refusal takes the place of the hint under the Endpoint field: "Use a public https:// address with a host name, without a user name or a password." The gateway calls the endpoint over the internet, so the rule refuses a local address. The key stays in its field.',
      props: { agentForm: 'refused' },
    },
    {
      slug: 'not-saved',
      title: 'Save failed',
      description:
        'Cal pressed Connect, and the save failed. A notice over the buttons says "Codex wasn\'t connected" and "The request failed. Try again." The key stays in its field, which is marked, so Cal can press Connect again.',
      props: { agentForm: 'not-saved' },
    },
    {
      slug: 'replace',
      title: 'Replace',
      description:
        'Cal pressed Replace on the Claude row. The form opens under the login, on Own endpoint, the kind of the login, with empty fields, because the app never shows the address or the key. The row keeps Connected, the host, and Remove, and the switch stays under the form, because it belongs to the org login, not to its key. The old login serves until the new one saves. Cancel closes the form, and Replace saves the new login.',
      props: { agentForm: 'replace' },
    },
  ],
})
