import { defineScreen } from '@mokly/mokly'
import {
  emptyDialog,
  NewWorkspaceDialogScreen,
  newWorkspaceDialogSchema,
} from '../../../../../screens/NewWorkspaceDialogScreen'

export const newWorkspaceDialogDictate = defineScreen({
  title: 'Dictate',
  description:
    'Dictate in the footer of the dialog, just before Create, as just before Send in the bar of a composer. Its text goes into the task at the caret, and Create stays off until the task has text. A phone always opens the page, so its view shows the page with Dictate in the place of Send, as app/new-workspace/dictate shows.',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: newWorkspaceDialogSchema,
  props: { ...emptyDialog, dictation: 'idle' },
  render: (props, context) => (
    <NewWorkspaceDialogScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'recording',
      title: 'Recording',
      description:
        'A recording at 0:12 in the dialog: × and Stop take the place of Dictate, just before Create, and Create waits while the recording and its transcription run.',
      props: { dictation: 'recording' },
    },
  ],
})
