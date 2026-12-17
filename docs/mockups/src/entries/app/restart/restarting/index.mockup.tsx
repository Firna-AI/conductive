import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const afterRestart = defineScreen({
  title: 'After Restart',
  description:
    'The header and the row show Starting. The chat shows the steps of the start under "Resuming the sandbox": every program ends, the cloud computer starts fresh with the files, and the startup script runs again. The start keeps the title of a resume, because older apps know only a create and a resume. Only the startup script brings programs back. The tools wait for the cloud computer, and the chat stays. After the start, the list of services is empty, as app/tools/services/resume/cold shows. A start that fails shows the error state with Try again, as app/restart/failed shows.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, sandbox: 'starting', lastStop: 'restart' },
  useCasePaths: ['user-flows/restart-the-computer'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
