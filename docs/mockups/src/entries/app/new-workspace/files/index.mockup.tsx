import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../screens/NewWorkspaceScreen'

export const files = defineScreen({
  title: 'Uploading files',
  description:
    'The user attaches two files to the first message of a new workspace, each at its place in the task: the sketch after "as the sketch", and the notes after "The notes". The workspace and its cloud computer do not exist yet. The sketch uploads, and its ring and "35%" show the share that the browser sent. The notes wait for their turn, with the spinner and "Uploading". Send waits until both are uploaded. The removal of a chip takes its file off the message.',
  rationale:
    'The user chose option A of decision 132 on 8 November 2026. The app stores each upload until the turn of its message starts, so the first message can carry files before the workspace has a cloud computer. This composer uses the same chips and rules as a session, as the Attachments page shows, also for a drop, a failed upload, and a file over 1 GB. A first message of only files can go, as the Only files state shows.',
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, files: 'uploading' },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'ready',
      title: 'Files uploaded',
      description:
        'Both files are uploaded, so their chips show their sizes, and Send is on. Send creates the workspace, and the first message waits with its files at their places while the sandbox starts.',
      rationale:
        'The files stay with the message while the workspace starts. When the turn starts, the app copies them into the cloud computer, so the chips of the waiting message open nothing yet, as app/attachments/queued shows.',
      props: { files: 'ready' },
    },
    {
      slug: 'only-files',
      title: 'Only files',
      description:
        'The message holds only the chips of the two uploaded files, with no words. Send is on, because a file alone is enough for the first message of a new workspace.',
      rationale:
        'A file can hold the whole task, such as a long paste that becomes a text file. A first message that needs words beside its chips was rejected, because the user then types words that add nothing.',
      props: { draft: 'empty', files: 'ready' },
    },
  ],
})
