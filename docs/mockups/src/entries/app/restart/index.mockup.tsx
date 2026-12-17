import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const restart = defineScreen({
  title: 'Restart the cloud computer',
  description:
    'The header state of a ready workspace is a button. It opens a menu with one item, Restart. The note under it says that Restart ends every program and service, installs updates, then starts the cloud computer again with the files. Restart first downloads the newest software, with a time limit. It is the way to a fresh computer, because a stop of some cloud computers keeps the running programs in memory. The words name no provider, so they stay true on each cloud computer. On a phone the menu is a sheet. Every member of an org that is not suspended can restart. The child pages show the question before Restart, the start after it, a failed update check, and a failed restart.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, overlay: 'restart' },
  useCasePaths: ['user-flows/restart-the-computer'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
