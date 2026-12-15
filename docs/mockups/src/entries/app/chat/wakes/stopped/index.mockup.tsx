import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const chatWakesStopped = defineScreen({
  title: 'The watched turn stopped',
  description:
    'A member pressed Stop in Debounce the address lookups to 250 ms. The line says "A turn stopped in" and shows the chip. It names no member, because the stop line of the watched session names who stopped its turn. The new turn reads that session.',
  rationale:
    'Moved here from a saved state of Woken by a watched turn, with the same path, so that page shows only its canonical screen. An end reason is a cause other than the end of the reply, such as the time limit of background work. Who stopped a turn is not one, so the line leaves it to the watched session.',
  relatedDocs: [
    'docs/protocol/session-calls.md',
    'docs/protocol/secret-late-answers.md',
  ],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'wake-stopped', banner: 'none' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
