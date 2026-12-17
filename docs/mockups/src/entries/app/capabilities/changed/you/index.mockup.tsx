import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const capabilitiesChangedYou = defineScreen({
  title: 'As the member who made the change',
  description:
    'Priya, who pre-approved VERCEL_TOKEN, opens the session of Cal while its turn runs. The note says "You pre-approved VERCEL_TOKEN." Every other member reads her name, and the agent gets it too. Cal lets other members use his login, so the bar of the composer says "Cal\'s login".',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'capabilities-changed',
    viewer: 'member',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
