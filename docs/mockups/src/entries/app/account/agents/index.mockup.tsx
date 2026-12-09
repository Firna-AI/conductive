import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountAgents, accountSchema } from '../../../../screens/accountState'

export const agents = defineScreen({
  title: 'Agents',
  description:
    'The Agents tab of the account holds the Claude and Codex logins that every org uses. Each login shows its kind and Remove: a subscription token for Claude, and an API key for Codex. A login never goes back to the browser, so the row shows no key. Under each login, the switch "Let other members\' messages use this login" says whether the messages of other members can use it in the sessions of the user. The Claude subscription token starts off, because a Claude subscription is for one person. The Codex API key starts on, because the owner of an API key can let a team use it. The hint under each switch also says that agents in turns that the user starts can still use the login when another member\'s message asks. Under the Codex API key, it names images as the example, as app/account/agents/codex-not-shared shows with the switch off. The link of a missing login, such as the Connect notice of New workspace, opens this tab with the form of that agent, as app/account/connect-claude shows.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: accountAgents,
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'codex-not-shared',
      title: 'Codex API key not shared',
      description:
        "Cal turned off the switch under his Codex API key, and the app saved the change. The hint says that the messages of other members in his sessions start a new session. Its second sentence says that agents in turns that Cal starts can still use this login when another member's message asks, for example to make images. The Claude hint gives no example, because a Claude login pays for no images.",
      props: { shareChange: 'codex-off' },
    },
    {
      slug: 'org-login',
      title: 'Agent served by an org login',
      description:
        'Cal has no Claude login of his own, and Acme has an org login for Claude. The Claude row keeps Connect, because Cal can still connect his own login for every org. Under it, a line says "Your new sessions in Acme use Acme\'s login." The line names the org and not the kind or the host, because the Agents tab of the org settings shows those to every member. Codex keeps its API key and its share switch. Futex and Firna have no org login, so no other line shows, and Claude has no login in those orgs until Cal connects one.',
      props: { orgLogin: 'no-own-login' },
    },
    {
      slug: 'every-member',
      title: 'Org login for every member',
      description:
        'Cal has his own Claude subscription token, and an admin of Acme turned on "Use for every member" under the Claude login of Acme. The Claude row stays as it was, with its share switch. Under the row, a line says "Your new sessions in Acme use Acme\'s login." His older sessions and his other orgs keep his own login. The line shows also for a connected agent, because the same default login from the server decides both cases.',
      props: { orgLogin: 'every-member' },
    },
  ],
})
