import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const restartRefused = defineScreen({
  title: 'The app refused the restart',
  description:
    'The member confirmed Restart, but the app refused it, here because the cloud computer stopped while the question was open. A toast says "Couldn\'t restart the cloud computer." with the reason of the app, as the failed restart of app/restart/failed names the cloud computer. The app also refuses a Restart while Continue or a repository change runs, and the toast then gives that reason. The header keeps its state, and nothing ends, so the toast gives no action.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, overlay: 'restart-refused' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
