import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const restartRefused = defineScreen({
  title: 'The app refused the restart',
  description:
    'The member confirmed Restart, but the app refused it, here because the cloud computer stopped while the question was open. A toast says "Couldn\'t restart the cloud computer." with the reason of the app. The header keeps its state, and nothing ends.',
  rationale:
    'Restart restarts the whole cloud computer (instabox decision 10 A), so the toast names the cloud computer, as the failed restart of app/restart/failed does (design call 42). The app also refuses a Restart while Continue or a repository change runs, and the toast then gives that reason. A refusal changes nothing, so the toast gives the reason and no action.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, overlay: 'restart-refused' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
