import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const chatWork = defineScreen({
  title: 'Open work of a turn',
  description:
    'The user opened the folded work of the finished turn. It lists its steps in order, one line each: each tool call as in an open run of tool calls, and each message with its first words. The user opened the second message, so its line grows to the full text. A message shows one line until a click opens it, so the other steps stay close together. The tool calls show as call lines, not as folds inside the fold, so one click shows each call. The answer and the end of the turn stay under the work.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, fold: 'open-message', banner: 'checks-running' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'steered',
      title: 'Message during a turn',
      description:
        'While the agent worked, the user asked for a debounce. The message joined the turn and started a new part of it. When the turn ended, each part folded its own work and kept its own answer in view: the progress that the user read before the message, then the final answer. So no fold hides the first answer.',
      props: { conversation: 'steered', fold: 'closed' },
    },
    {
      slug: 'mac-command',
      title: 'Mac command and lost data',
      description:
        'The work of a finished turn holds a command that ran on the Mac of Cal and a tool update that was lost. Both folded with the work at their place, and the line of the fold counts only the tool call and the messages. The user opened the fold, so the card of the command and the lost line show among the steps.',
      props: { conversation: 'mac-in-work', fold: 'open' },
    },
    {
      slug: 'table',
      title: 'Tables in open work',
      description:
        'The work of a finished turn holds two messages with tables. The first message is closed: its line shows the cells of its table as text, with a dot between two cells, and an ellipsis cuts it. The user opened the second message, so its line shows its first words, and its table shows under the line. The table starts at the left edge of the text, because a table needs the width of the chat to read.',
      relatedDocs: [
        'docs/protocol/chat-markdown.md',
        'docs/protocol/chat-tables.md',
      ],
      props: { conversation: 'tables-in-work', fold: 'open-message' },
    },
  ],
})
