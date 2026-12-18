import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../screens/NewWorkspaceScreen'

export const newWorkspaceDictate = defineScreen({
  title: 'Dictate',
  description:
    'Dictate in the composer of New workspace, just before Send, as in the chat. Its text goes into the task at the caret, and Send creates the workspace with it. The task is empty, so on a phone Dictate takes the place of Send until the task has text. The New workspace dialog shows Dictate just before Create, as app/new-workspace/dialog/dictate shows.',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, draft: 'empty', dictation: 'idle' },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'recording',
      title: 'Recording',
      description:
        'A recording at 0:12 in the composer of New workspace: × and Stop take the place of Dictate, and Send waits. On a phone, the recording keeps the place of Send.',
      props: { dictation: 'recording' },
    },
  ],
})
