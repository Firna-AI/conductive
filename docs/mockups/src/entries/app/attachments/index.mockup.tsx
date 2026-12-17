import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const attachments = defineScreen({
  title: 'Attachments',
  description:
    'A file uploads. Cal dropped a screenshot into the message, after "The screenshot", and the console log has its place later in the sentence. Each file is a chip in the text, so the text can say where each file belongs. The screenshot uploads: a ring takes the place of its icon, and "64%" the place of its size, the share of the file that the browser sent. The log is uploaded, so it shows its size. Send waits until the screenshot is uploaded. The app stores each upload outside the cloud computer, then copies the file into the cloud computer when the turn of its message starts. So a file uploads also before a new workspace has a cloud computer, and while a stopped one starts. The removal of a chip takes its file off the message and stops its upload. The child pages show a drop, a failed upload, a file over 1 GB, the sent message, the file tab of a sent screenshot, its stored picture while the cloud computer is stopped, the files of a first message, and a turn that failed because a file is no longer in the cloud computer.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'uploading' },
  useCasePaths: ['user-flows/drop-a-file'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
