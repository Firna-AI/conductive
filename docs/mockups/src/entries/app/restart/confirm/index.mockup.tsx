import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

const flow = ['user-flows/restart-the-computer']

export const restartConfirm = defineScreen({
  title: 'The question before Restart',
  description:
    'Restart in the menu of the header state always asks first, in a dialog on desktop and in a sheet on a phone. The question "Restart the cloud computer?" says that it ends every program, service, and terminal command, and any agent turn, for everyone in this workspace, and that the files and the chat stay. Restart confirms in the danger tone and leads to the start. Cancel changes nothing.',
  rationale:
    'Instabox decision 10 A makes Restart a cold restart of the whole cloud computer, so it ends the programs of every member. It always asks first, as the Stop of a service does (design call 27). A restart is a main way out of a stuck turn, so the question does not refuse the restart while an agent works.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, overlay: 'restart-confirm' },
  useCasePaths: flow,
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'working',
      title: 'While an agent works',
      description:
        'An agent works when the member presses Restart. The header shows Working, and the same question says that the agent turn ends too. Cancel keeps the agent working.',
      props: { conversation: 'running' },
    },
  ],
})
