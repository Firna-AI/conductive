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
