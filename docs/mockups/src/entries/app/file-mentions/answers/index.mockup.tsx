import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const fileMentionAnswers = defineScreen({
  title: 'File chips in answers',
  description:
    'The agent answers with the files that it changed and used, and with a screenshot of the result. Each file of the workspace that the answer names shows as a file chip, the same chip as in the messages of members. The bold mention `**@src/app/checkout/AddressForm.tsx**` shows as a bold chip. The absolute path of the screenshot in code shows as the chip after.png, because it starts with the repository folder. The path with the lines `:19-22` shows as the chip useAddressAutocomplete.ts:19-22. A press on that chip opens the file at those lines. The Markdown image of the screenshot shows as a small picture at its place in the line, and the words of the line keep to its top edge. The picture keeps its proportions and fits the width of the answer, up to a height of 240 px. The height limit keeps the answer short to read, and the file tab shows the full size. Its alternative text is the label, Postcode field on a phone, and its title is the path. A press on the picture opens the screenshot in the file tab, as a press on the chip after.png does. The path in the billing service stays code, because it is in another repository, and All files lists only the workspace repository. The command in the code block stays code too, also its path. A heading and a table cell show an image as a link, because a picture breaks the layout of the heading or of the row. The child pages show the picture while it loads, the stored picture while the cloud computer is stopped and in an archived workspace, the stored picture that a press on it opens then, the pictures in the work of a turn, and the picture of an SVG drawing.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'file-answer' },
  useCasePaths: ['user-flows/open-a-file-from-an-answer'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
