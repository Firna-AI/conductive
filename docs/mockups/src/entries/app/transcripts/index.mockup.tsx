import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const transcripts = defineScreen({
  title: 'Copy a transcript',
  description:
    'Transcript copied. Cal opened the menu of the Address autocomplete tab, which does not show, and chose Copy full transcript. The menu closed, and a toast at the bottom right says "Transcript copied". The clipboard holds the session as Markdown, with every fold open. Copy concise transcript copies it with each fold closed. The server builds the Markdown from the stored events, so a tab that never showed copies its whole session too. Untitled, the new session, stays the shown tab, so the chat in view does not change. On a phone, the menu was a sheet, and the toast spans the bottom of the screen.',
  relatedDocs: ['docs/protocol/session-transcripts.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, tab: 'new-session', copyTranscript: 'copied' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'failed',
      title: 'Copy failed',
      description:
        'The request or the clipboard write failed. The toast says "The transcript didn\'t copy. Try again." with the error mark, so Cal opens the menu again and chooses the same item. One toast covers both failures, because the next step is the same. The app keeps the text of a refused write for one minute, so the next press of the same item writes it at once. Untitled stays the shown tab.',
      props: { copyTranscript: 'failed' },
    },
    {
      slug: 'archived',
      title: 'Archived workspace',
      description:
        'Checkout address autocomplete is archived, so its chat is read-only. A right click on the Address autocomplete tab opens its menu with only Copy link, Copy concise transcript, and Copy full transcript. Rename session, Move left, Move right, Close other tabs, and Close tabs to the right change the workspace, so the menu leaves them out and shows no greyed rows that never turn on. The copy items stay, because a copy changes nothing, and an archived workspace holds finished work that a member is likely to keep. A file or diff tab of a read-only workspace, such as a workspace of a suspended org, opens a menu with only Copy path, as app/files/menu/read-only-tab shows. On a phone, a long press on the tab opens the three items as a sheet, and no drag starts.',
      props: {
        tab: 'session',
        sandbox: 'archived',
        conversation: 'history',
        banner: 'merged',
        overlay: 'tab-menu',
        copyTranscript: 'none',
      },
    },
  ],
})
