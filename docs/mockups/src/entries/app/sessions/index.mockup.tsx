import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const sessions = defineScreen({
  title: 'Sessions',
  description:
    'A new session, after + at the end of the tabs: an empty chat with its own model picker. It has no title yet, so its tab says Untitled until its first message with text. The first session takes the title that the app gives the workspace, and each other session takes the first line of its first message. The empty chat and + still say New session, because they name the action, not the session. It works on the same branch and the same cloud computer as the two other sessions. The user started it, so its composer names no login.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, tab: 'new-session' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'history',
      title: 'Session history',
      description:
        'The clock after + opens the sessions whose tabs the user closed, the last closed first. Each row shows the mark of the agent of its last message, the title, the time since it closed, and the arrow that reopens it as a tab with its chat. Each title is the first line of the first message of its session, and the row shortens a long title. The oldest session has only a screenshot and no text, so it has no title and shows Untitled. On a phone the history is a sheet.',
      props: { tab: 'session', overlay: 'history' },
    },
    {
      slug: 'close',
      title: 'Close a running session',
      description:
        'The user closes the tab of a session whose turn runs. The app asks first, because closing stops the turn. The session then moves to the history. On a phone the question is a sheet.',
      props: {
        tab: 'session',
        conversation: 'running',
        banner: 'none',
        overlay: 'close-session',
      },
    },
    {
      slug: 'no-starter-login',
      title: "Starter's login not available",
      description:
        'Cal started Address autocomplete, then removed the Claude login from the account. Priya opens the session, whose chat stays as it was, and writes a message. The notice over the composer says that the message starts a new session, so Priya knows where the message goes before Send. Send opens the new session.',
      props: { tab: 'session', viewer: 'member', composer: 'no-starter-login' },
    },
    {
      slug: 'linked',
      title: 'Linked session',
      description:
        'The message of Priya opened a new session as the last tab. The title of the tab is the first line of that message, cut at a word boundary to 60 characters. The session starts empty. It holds a line that links back to Address autocomplete, then the message, and the agent works on it. The line names no reason, because the reason can change after the session opens. It runs on the default login of Priya, its starter, here her own Claude login. A message of Priya also opens such a session when Cal keeps the login for the messages of Cal, as app/composer/not-shared shows, and after an admin removed the org login of a session, as app/composer/org-login/removed shows.',
      props: {
        viewer: 'member',
        tab: 'linked-session',
        conversation: 'linked',
      },
    },
  ],
})
