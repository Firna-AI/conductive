import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const attachmentsTooLarge = defineScreen({
  title: 'File over 1 GB',
  description:
    'The user also chose a screen recording over 1 GB. The composer does not attach the recording, and it does not upload, so the text gets no chip for it. The app checks the size before the upload, so the user does not wait for an upload that the app refuses. The notice over the composer names the file and says that each file can be up to 1 GB. It gives no size of the file, because the app shows sizes in units of 1024, and the limit counts in units of 1000. "Attach a smaller file" opens the file picker. The screenshot and the log keep their chips, and Send takes the message with them.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'too-large' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
