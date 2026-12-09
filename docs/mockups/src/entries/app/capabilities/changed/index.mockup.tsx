import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const capabilitiesChanged = defineScreen({
  title: 'The note of a change',
  description:
    'While the agent of Address autocomplete runs the address tests for Cal, Priya pre-approves VERCEL_TOKEN in the Capabilities of the workspace. A line of the app shows in the chat at the time of the change, centred and muted, with the Capabilities icon: "Priya Raman pre-approved VERCEL_TOKEN." The name of the secret is in code style. Each session whose facts change shows the note, so members see what the agent was told and who made the change. The note belongs to no turn, so it does not fold with the work when the turn ends. It names secrets only, never a value. The agent gets the same words in its running turn, as a steer. It then deploys the preview with VERCEL_TOKEN, and no card asks: the card of the run says "Pre-approved for this workspace".',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'capabilities-changed' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
