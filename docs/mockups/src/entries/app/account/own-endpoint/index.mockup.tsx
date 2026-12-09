import { defineScreen } from '@mokly/mokly'
import { productName } from '../../../../../../../src/shared/brand'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountAgents, accountSchema } from '../../../../screens/accountState'

export const ownEndpoint = defineScreen({
  title: 'Own endpoint',
  description: `Cal chose Own endpoint in the form of Claude, to run Claude on a gateway or a proxy. The form says that the endpoint must serve the Anthropic Messages API and the Claude models that the picker offers: Opus 5.5, Sonnet 5.5, and Fable 5.1. The Endpoint field shows the example https://gateway.example.com, without /v1. Its hint says "Requests go through ${productName} to https://gateway.example.com/v1/messages", and it follows the address that Cal types. The gateway of the app, not the cloud computer, sends each model request to the endpoint, so the hint says that the requests go through the app. The API key field takes the key of the endpoint. Codex already runs on Cal's proxy, so the line under its row says "Own endpoint at proxy.example.com", and its share switch is on.`,
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountAgents, form: 'claude', ownEndpoint: 'form' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'typed',
      title: 'Address that the form saves',
      description: `Cal typed https://proxy.example.com/v1/, with a final /v1 and a trailing slash, and pasted the key. The hint says "Saves as https://proxy.example.com", without the /v1 and the slash, then "Requests go through ${productName} to https://proxy.example.com/v1/messages". Each request path of Claude already starts with /v1, so the form drops a final /v1 of a Claude address. Connect saves the login.`,
      props: { ownEndpoint: 'typed' },
    },
    {
      slug: 'codex',
      title: 'Codex on an own endpoint',
      description: `Claude runs on Cal's proxy, and Connect opened the form of Codex on its own endpoint kind. The form says that the endpoint must serve the OpenAI Responses API and the Codex models that the picker offers: GPT-6.1 Sol and GPT-6 Astra. The example address ends with /v1, and the hint says "Requests go through ${productName} to https://gateway.example.com/v1/responses". Codex adds /responses to the address and refuses the Chat Completions API, so the endpoint must serve the Responses API. The shared rule keeps the /v1 of a Codex address.`,
      props: { form: 'codex' },
    },
    {
      slug: 'refused',
      title: 'Address refused',
      description:
        'Cal typed http://localhost:8317, the address of a proxy on Cal\'s own computer, and pressed Connect. The form refused the address, so the Endpoint field says why in place of its hint: "Use a public https:// address with a host name, without a user name or a password." The gateway calls each endpoint over the internet, so the rule accepts only a public https:// address. It also refuses an IP address as the host, because a fetch from the Worker to an IP address can fail. The key stays in its field, so Cal changes only the address.',
      props: { ownEndpoint: 'refused' },
    },
    {
      slug: 'connected',
      title: 'Connected on an own endpoint',
      description:
        'Claude and Codex both run on Cal\'s proxy. Each row shows Connected and Remove, and the line under it says "Own endpoint at proxy.example.com". The row never shows the key or the full address, because the address can hold a secret in its path or its query. The kind sits under the row with the host, so a phone shows both in full. The switch that lets the messages of other members use the login is on. Its hint names no images, also under Codex, because an own endpoint pays for no images.',
      props: { form: 'none', ownEndpoint: 'connected' },
    },
  ],
})
