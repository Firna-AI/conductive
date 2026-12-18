import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../screens/AccountScreen'
import { accountGeneral, accountSchema } from '../../../screens/accountState'

export const account = defineScreen({
  title: 'Account',
  description:
    'Settings, a dialog over the workspace list of Acme, open at Account › General. Its list holds the Account group, with General, Agents, Preferences, Keyboard shortcuts, and Stats, and the Acme group, with the seven tabs of the org settings. The tabs sit in a list on the left, because many tabs at the top do not fit a phone. Each tab is a link with its own address. Close and Esc return to the page below. General shows the GitHub sign-in with Sign out, then the GitHub App that every org shares and the accounts where it is installed. The account shows no plan, because the app is free for now. At the end of General comes the invite code of the user: the invite link with Copy, the code alone, and 3 of 5 invites left. The Agents tab holds the Claude and Codex logins, as app/account/agents shows. The Stats tab holds the counts of the person, as app/account/stats shows. The avatar at the bottom of the rail and Command-comma open this tab. On a phone the tab is a screen of its own, with Settings as the way back to the list at app/settings.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: accountGeneral,
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
