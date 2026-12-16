import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const capabilitiesChangedIdle = defineScreen({
  title: 'An idle session',
  description:
    'No turn runs when Priya pre-approves VERCEL_TOKEN. The note shows at the time of the change, after the last turn, and no turn starts for it, because such a turn would wake each open session, use tokens, and act for Priya. Later Cal asks for a preview. The agent gets the words of the note in the same prompt as his message, so it says that VERCEL_TOKEN is pre-approved now, and it deploys the preview with no card.',
  relatedDocs: ['docs/protocol/capabilities-agents.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'capabilities-changed-idle' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
