import { defineScreen } from '@mokly/mokly'
import {
  emptyDialog,
  NewWorkspaceDialogScreen,
  newWorkspaceDialogSchema,
} from '../../../../../screens/NewWorkspaceDialogScreen'

export const newWorkspaceDialogFiles = defineScreen({
  title: 'Uploading files',
  description:
    'The task is written, and the user attached a sketch and some notes, each as a chip at its place in the task. The sketch uploads, and its ring and "35%" show the share that the browser sent. The notes wait for their turn, with the spinner and "Uploading". Create is off until both are uploaded. The removal of a chip takes its file off the message.',
  relatedDocs: [],
  propSchema: newWorkspaceDialogSchema,
  props: { ...emptyDialog, draft: 'message', files: 'uploading' },
  render: (props, context) => (
    <NewWorkspaceDialogScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'drop',
      title: 'Drop files',
      description:
        'The task is written, and the notes have their place. The user drags the sketch over the dialog. The whole dialog card shows the drop state: a full border in the accent colour. The card is the message box, because it holds the text, the controls, and their padding. The pointer is over the text after "as the sketch", so the drop caret stands there. The real caret moves only at the drop, so a cancelled drag leaves the draft as it was. A drop on the header, the notices, or the footer puts the files at the caret, or at the end. A phone always opens the page and has no drag, so its view has the caret where a pick from the paperclip goes.',
      props: { files: 'drop-over' },
    },
    {
      slug: 'only-files',
      title: 'Only files',
      description:
        'The message holds only the chips of the two uploaded files, with no words. Create is on, because a file alone is enough for the first message of a new workspace.',
      props: { draft: 'empty', files: 'ready' },
    },
  ],
})
