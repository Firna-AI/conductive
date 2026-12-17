import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountAgents, accountSchema } from '../../../../screens/accountState'

export const connectClaude = defineScreen({
  title: 'Connect Claude',
  description:
    'Connect opened the form of Claude under its row. Claude connects with a subscription token, which the user makes with claude setup-token on their computer, with an Anthropic API key, or with an own endpoint, as app/account/own-endpoint shows. The notice of the composer for a missing agent leads here. So does the notice of the New workspace dialog.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountAgents, form: 'claude' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'api-key',
      title: 'Connect Claude with an API key',
      description:
        'The user chose API key in the switch of the Claude form. The form asks for an Anthropic API key, with a link to the page where Anthropic makes one. Connect leads to the account.',
      props: { form: 'claude-api-key' },
    },
  ],
})
