import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const composer = defineScreen({
  title: 'Composer',
  description:
    'A message with two uploaded files in a sentence. Each file is a chip at its place in the text, with the icon of its kind, its name, and its size, so the text says what each file shows. The paperclip puts each picked file at the caret, or at the end, and a drop puts it at the place under the pointer. Send takes the message with its files. Each chip shows its icon in a cell at its start, which a pointer turns into a × that removes the file, as `app/file-mentions/chips/attached-file` shows. The Attachments page shows a drop, an upload that runs or fails, a file over the size limit, and sent files. One picker sets the model and the effort of the next message, such as "Opus 5.5 High". It names no agent, so it stays short. The Capabilities icon beside the paperclip opens what the agents of the workspace can use, as app/capabilities shows. A phone holds the paperclip and Capabilities in the menu of one + button, as app/capabilities/menu shows. The user started the session, so the bar names no login. Every composer uses the same controls, also the one of a new workspace.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'attachments' },
  useCasePaths: ['user-flows/drop-a-file'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
