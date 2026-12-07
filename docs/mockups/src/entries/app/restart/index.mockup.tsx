import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const restart = defineScreen({
  title: 'Restart the software or the computer',
  description:
    'The header state of a ready workspace is a button. It opens a menu with Restart and Restart computer. The note under Restart says that it restarts the agents and the port previews and installs updates, and that services keep running. The note under Restart computer says that it ends every program and service, then starts the cloud computer again with the files. On a phone the menu is a sheet. The child pages show the question of Restart while an agent works, Starting after Restart, a failed update check, a failed restart, and Restart computer with its question and its start.',
  rationale:
    "Cal asked on 16 November 2026 for a header state that opens a menu with a restart. Cal chose that Restart restarts the agent runner and the preview relay in the running cloud computer, and keeps the shells of the terminals. An open terminal tab disconnects until the agents are back, and offers Reconnect. Cal also chose that Restart first downloads the newest software, with a time limit. Every member of an org that is not suspended can restart. Starting, Stopped, Couldn't start, and Archived show the state as plain text. The services of app/tools/services run outside the agent runner, so Restart keeps them running, from services decision 19 A of 20 November 2026. The commands that agents started under the runner end with it. Cal chose instabox decision 10 B on 7 December 2026: Restart computer, a restart of the whole cloud computer beside Restart, for the same states (design call 27). A note under each item tells the two apart, because Restart keeps the programs that Restart computer ends.",
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, overlay: 'restart' },
  useCasePaths: ['user-flows/restart-the-computer'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
