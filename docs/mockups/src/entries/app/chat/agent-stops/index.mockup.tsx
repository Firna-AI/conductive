import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const chatAgentStops = defineScreen({
  title: 'Stopped by an agent',
  description:
    'In Checkout address autocomplete, the agent of the second session, Debounce the address lookups to 250 ms, stopped the turn of the first session, Address autocomplete, with a workspace tool. No member pressed Stop, so the line names no member. It says "Stopped from", then the session chip of the second session: the state mark and the label of the workspace, the icon of a session tab, and the title of the session. The words come before the chip, because the title of a session often reads as a command. The rest of the turn shows as after a Stop: the work before the last message of the agent folds into one line, and the call that the stop cut off shows as stopped. The second session still works, so the workspace and the mark of the chip show that it works. A press on the chip shows the second session. The composer is ready for the next message. On a phone the chip moves under the words whole. The variant shows a stop from a session of another workspace.',
  relatedDocs: [
    'docs/protocol/messages-and-attachments.md',
    'docs/protocol/session-transcripts.md',
  ],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'stopped-from', banner: 'none' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'other-workspace',
      title: 'From another workspace',
      description:
        'In Saved carts, the same agent of Checkout address autocomplete stopped the first turn during a search. The chip shows W-395, the label of the other workspace, with the state mark of that workspace. The title of the session does not change live, because the chat reads it when it loads, but the state mark is live. The turn of that agent goes on, so the mark and the row of that workspace show that it works. The search that the stop cut off shows as stopped. A press on the chip opens Checkout address autocomplete and shows the second session.',
      props: {
        workspace: 'saved-carts',
        conversation: 'stopped-from-other',
        banner: 'no-commits',
      },
    },
    {
      slug: 'unknown-source',
      title: 'From a workspace not in the list',
      description:
        'The agent of a session in a workspace that the list of the org does not hold stopped the turn of Address autocomplete, such as before the list loads. The line still says "Stopped from", then the link of that session as text, in place of a chip, because a chip shows only data that the app already shows the reader. The link holds the IDs of the org, the workspace, and the session, so it is long. The line never cuts it short, because its IDs name the session. A narrow chat breaks it at any character, so it stays inside the line and needs no sideways scroll. The rest of the turn shows as after a Stop, and the composer is ready for the next message.',
      props: { conversation: 'stopped-from-unknown' },
    },
  ],
})
