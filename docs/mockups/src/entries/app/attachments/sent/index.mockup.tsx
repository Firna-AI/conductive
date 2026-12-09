import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const attachmentsSent = defineScreen({
  title: 'Sent files',
  description:
    "The message went with its two files. Each file shows as a chip at its place in the text: the icon of its kind, its name, and its size in a muted colour. A press on the chip of the screenshot opens its copy in the cloud computer in the temporary tab. Nothing shows under the message, because the text shows both files. The text holds `@` and the copy path of each file at its place, so the agent reads each path where the member put the file. The turn runs, and the agent's first answer says what the screenshot shows.",
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, conversation: 'sent-files', composer: 'empty' },
  useCasePaths: ['user-flows/drop-a-file'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'listed',
      title: 'Files without a place',
      description:
        'A message from before files had a place in the text. Its text holds no mention of its files, so they show under the message, at the right, with their sizes. A file of a message that its text does not show always shows there, so each member sees what the agent got.',
      props: { conversation: 'sent-files-listed' },
    },
  ],
})
