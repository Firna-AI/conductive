import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

const flow = ['user-flows/restart-the-computer']

export const restartComputer = defineScreen({
  title: 'Restart the cloud computer',
  description:
    'Restart computer in the menu of the header state asks first, in a dialog on desktop and in a sheet on a phone. The question "Restart the cloud computer?" says that it ends every program, service, and terminal command, and any agent turn, for everyone in this workspace, and that the files and the chat stay. Restart computer confirms in the danger tone, and Cancel changes nothing.',
  rationale:
    'Cal chose instabox decision 10 B on 7 December 2026: "we already have a restart on the ready dropdown". A stop of some cloud computers now keeps the running programs in memory (instabox decisions 3 and 6), and Restart keeps the services and the shells of the terminals. So Restart computer gives a fresh computer on request, with no program from before. It always asks first, because it ends the programs of every member, as the Stop of a service does. The words say what it does to this computer and name no provider, so they stay true on each cloud computer (design call 27).',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, overlay: 'restart-computer' },
  useCasePaths: flow,
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'starting',
      title: 'After Restart computer',
      description:
        'The header and the row show Starting. The chat shows the steps of the start: every program ends, the cloud computer starts fresh with the files, and the startup script runs again. The tools wait for the cloud computer, and All files and Changes keep their saved lists. A message waits in the queue until the start ends. After it, the list of services is empty, as app/tools/services/resume/cold shows. A start that fails shows the error state with Try again, as after each failed start.',
      rationale:
        'Restart computer stops the cloud computer and starts it again, so the workspace shows the start of a resume, with steps of its own. The steps say that every program ends and that the files stay. Only the startup script brings programs back, as at each start that follows a stop that ended every program.',
      props: { overlay: 'none', sandbox: 'starting', lastStop: 'restart' },
      useCasePaths: flow,
    },
  ],
})
