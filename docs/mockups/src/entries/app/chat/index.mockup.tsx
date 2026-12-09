import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const chat = defineScreen({
  title: 'Chat',
  description:
    'A finished turn: the request, its work folded into one line, "11 tool calls, 2 messages", and the answer of the agent under it. The work folds, so the answer sits right under the request. The turn ends with its duration and the files it changed. The agent opened a pull request, whose checks run. The child pages show running, stopped, and failed turns, turns that an agent stopped from a session, the open work of a turn, tables, lists, headings, quotes, rules, and emphasis in replies, Explain on the text of the chat, with its popover and its marks, the data that the chat does not have, the notice that shows only when the repair of a lost update without a session fails, the files that the cloud computer could not read, a turn whose background work stopped at the time limit, and a fast turn that ran at standard speed.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, banner: 'checks-running' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
