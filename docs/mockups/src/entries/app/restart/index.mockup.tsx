import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const restart = defineScreen({
  title: 'Restart the cloud computer',
  description:
    'The header state of a ready workspace is a button. It opens a menu with one item, Restart. The note under it says that Restart ends every program and service, installs updates, then starts the cloud computer again with the files. On a phone the menu is a sheet. The child pages show the question before Restart, the start after it, a failed update check, and a failed restart.',
  rationale:
    'Cal asked on 16 November 2026 for a header state that opens a menu with a restart, and chose that Restart first downloads the newest software, with a time limit. Every member of an org that is not suspended can restart. Starting, Stopped, Couldn\'t start, and Archived show the state as plain text. Cal chose instabox decision 10 A on 8 December 2026: "can we just have one reset button, we don\'t need 2". The one Restart restarts the whole cloud computer cold. It ends every program, service, terminal command, and agent turn, keeps the files and the chat, and installs updates. It replaces the Restart that kept the services and the shells of the terminals, and the second item Restart computer of instabox decision 10 B. A stop of some cloud computers keeps the running programs in memory (instabox decisions 3 and 6), so Restart is the way to a fresh computer. The automatic restart when the agents are away stays as it is. The words say what Restart does to this computer and name no provider, so they stay true on each cloud computer (design call 27).',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, overlay: 'restart' },
  useCasePaths: ['user-flows/restart-the-computer'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
