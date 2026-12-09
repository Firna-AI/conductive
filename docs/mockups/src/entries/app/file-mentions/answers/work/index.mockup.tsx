import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const fileMentionAnswersWork = defineScreen({
  title: 'In the work of a turn',
  description:
    'Cal opened the folded work of a finished turn, and its last message. The first message is closed, so its line shows the Markdown image of the screenshot before the fix as the link Postcode field before the fix, and the line stays one line. Closed lines keep the steps of the work close together, and a picture would break the line. The open message shows the screenshot after the fix as its picture, as an answer does. A press on the picture or on the link opens the file tab, and the line stays open or closed.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'file-answer-in-work',
    fold: 'open-message',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
