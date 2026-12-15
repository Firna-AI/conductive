import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const chatWakesFailed = defineScreen({
  title: 'The watched turn failed',
  description:
    'The watched turn failed. The line says "A turn failed in" and shows the chip. It shows no error, because the text of an error can be long, and the watched session shows it. The new turn read that session, and its answer gives the cause and asks whether to send the task again. The work of the new turn folds into one line, and the line of the wake stays in view above it. The composer is ready for the next message.',
  rationale:
    'Moved here from a saved state of Woken by a watched turn, with the same path, so that page shows only its canonical screen. Watch decision 6 B keeps raw errors in the watched session, where the agent reads them.',
  relatedDocs: [
    'docs/protocol/session-calls.md',
    'docs/protocol/secret-late-answers.md',
  ],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'wake-failed', banner: 'none' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
