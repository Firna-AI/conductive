import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const composerDictateInserted = defineScreen({
  title: 'Text after Stop',
  description:
    'The text of the recording went into the empty field, as a paste of plain text does: one step of undo, and a pasted workspace link would become a chip. Long text stays text, and never becomes an attached file. On a computer the field takes the focus, with the caret after the text, so Cal can edit it or press Enter to send it, and Dictate shows again for more text at the caret. A phone keeps its keyboard closed, and Send takes the place of Dictate. The app never sends the message by itself, and the message goes as a typed message.',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, dictation: 'inserted' },
  useCasePaths: ['user-flows/dictate-a-message'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
