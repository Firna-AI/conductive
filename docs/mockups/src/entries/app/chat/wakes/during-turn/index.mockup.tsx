import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const chatWakesDuringTurn = defineScreen({
  title: 'A wake during a turn',
  description:
    'Cal asked for a test of an address without a postcode after the hand-off, and the turn of that message runs. The watched turn finished while it ran, so the line joins the running turn as a new part, as a message during a turn does. So the session runs one turn at a time. The turn keeps its sender. Its earlier tool calls show as one closed run, and its newest run shows the read of the watched session.',
  relatedDocs: [
    'docs/protocol/session-calls.md',
    'docs/protocol/secret-late-answers.md',
  ],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'wake-during-turn',
    banner: 'none',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
