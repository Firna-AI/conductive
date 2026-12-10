import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const restartUpdateCheckFailed = defineScreen({
  title: 'The update check failed',
  description:
    'The cloud computer could not check for updates in time. A toast says so over the start, and the restart goes on with the installed software.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    sandbox: 'starting',
    lastStop: 'restart',
    overlay: 'restart-update-failed',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
