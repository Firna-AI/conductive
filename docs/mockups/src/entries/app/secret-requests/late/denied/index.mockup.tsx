import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const lateDenied = defineScreen({
  title: 'Denied later',
  description:
    'Cal denied the late request. The widget says Denied, and its line says that he denied it. No line and no turn follow, and the workspace no longer needs input. A late deny sends nothing, because the tool call of the agent already ended.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'secret-late-denied' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
