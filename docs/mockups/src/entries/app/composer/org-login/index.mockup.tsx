import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const composerOrgLogin = defineScreen({
  title: 'Org login',
  description:
    'Cal started Address autocomplete while the org login of Acme served his new sessions, so the session runs on that login. A session keeps the login of its first message, so the prompt cache stays. Cal writes a message while his turn runs. The bar of the composer box says "Acme\'s login" after the model picker, also for Cal, who started the session. Every member of Acme sees the same label in this session, because the org login is no member\'s own login. Each message runs on the org login. On a phone, when the bar is too narrow, the effort of the picker gives way first, then the name, each with an ellipsis.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    composer: 'attachments',
    conversation: 'running',
    login: 'org',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'new-session',
      title: 'New session on the org login',
      description:
        'Priya, a member of Acme, has no Claude login of her own. By default, the own login of a member comes first, and the org login serves otherwise. She opens a new session with +. The bar of the composer box says "Acme\'s login" after the model picker, so Priya sees that the session runs on the org login. The composer shows no notice that asks to connect Claude, and Send goes on once she writes a message. The model picker follows the model list of the org endpoint, as app/chat/endpoint-models/org shows.',
      props: {
        tab: 'new-session',
        composer: 'empty',
        conversation: 'history',
        viewer: 'member',
      },
    },
    {
      slug: 'every-member',
      title: 'Org login for every member',
      description:
        'Cal has his own Claude login. An admin of Acme turned on "Use for every member" under the Claude login of Acme. Cal opens a new session with +, and the bar says "Acme\'s login" after the model picker. While the org login cannot be used, his own login serves, and the label goes away. His older sessions keep their logins, so the session of Cal on his own login still names no login.',
      props: {
        tab: 'new-session',
        composer: 'empty',
        conversation: 'history',
        viewer: 'admin',
      },
    },
    {
      slug: 'started-session',
      title: "Another member's new session",
      description:
        'Cal opened a new session with + and has not written in it yet. His new sessions take the org login of Acme. Priya opens that session and the model picker. The bar of the composer box says "Acme\'s login" after the model picker, because the first message takes the login of Cal\'s new sessions. The session keeps no login until that message, so a change of the default login of Cal before then still applies. The picker hides Fable 5.1, which the model list of the gateway of Acme does not name. So the menu leaves out the favourite Fable 5.1 Low, and All models leaves out Fable 5.1. The session has no messages, so no favourite shows the external link icon.',
      props: {
        tab: 'started-session',
        composer: 'picker-unlisted',
        conversation: 'history',
        viewer: 'member',
      },
    },
    {
      slug: 'removed',
      title: 'Org login removed',
      description:
        'An admin of Acme removed the Claude login of Acme. Priya opens Address autocomplete, which ran on that login, and writes a message. The notice over the composer says that the message starts a new session, because "Acme\'s Claude login is not available." The notice shows before Send, so Priya knows where the message goes. The bar names no login, because the message runs on the own Claude login of Priya. The chat stays as it was. Send opens the new session, as app/sessions/linked shows. When an admin replaces the org login instead, the session keeps it and uses the new key.',
      props: {
        composer: 'no-starter-login',
        conversation: 'history',
        viewer: 'member',
      },
    },
  ],
})
