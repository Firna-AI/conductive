import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountAgents, accountSchema } from '../../../../screens/accountState'

export const connectCodex = defineScreen({
  title: 'Connect Codex',
  description:
    'Claude is connected, and Connect opened the form of Codex. Its switch starts on API key, so the form asks for an OpenAI API key, with a link to the page where OpenAI makes one. API key comes first, because it needs no step before it, and a ChatGPT sign-in needs a setting of ChatGPT first. The other choices are Own endpoint, as app/account/own-endpoint/codex shows, and ChatGPT plan, a sign-in to the ChatGPT plan of the user, as app/account/connect-codex/chatgpt shows. The notice of the composer for a missing Codex leads here.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountAgents, form: 'codex' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
