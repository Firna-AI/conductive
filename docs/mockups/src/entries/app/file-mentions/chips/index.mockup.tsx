import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

const flow = ['user-flows/mention-a-file']

export const fileMentionChips = defineScreen({
  title: 'File chips',
  description:
    'Cal picked a file and a folder from the list. Each shows as a chip in the text: the icon and the name, with a line between them. The title of a chip gives the whole path. The draft holds `@` and the path inside the repository, and the agent gets that text. Both agents start in the repository folder, so the path is exact. A chip is one unit of the text, and Backspace removes it whole. On a phone each chip ends with a ×, which removes it.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'file-chips' },
  useCasePaths: flow,
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'pointer',
      title: 'Remove a chip',
      description:
        'The pointer is over the icon of the file chip. A × takes the place of the icon, and a press on it removes the chip as one step of undo. The × takes no keyboard focus, because Backspace removes a chip in the text. A press on the name opens the file, as a press in All files does. On a phone the chips keep their icons and show the × at the end.',
      props: { composer: 'file-chip-pointer' },
    },
    {
      slug: 'sent',
      title: 'Sent',
      description:
        'Cal sent the message. It shows the file chip and the folder chip. The file has a tab, so a press on the file chip shows that tab, as a press in All files does. A press on the folder chip shows All files with the folder open. The answer of the agent shows its mentions and the path `src/lib` in code as chips too, as app/file-mentions/answers shows. The function name `lookupAddress` stays code.',
      props: { conversation: 'mention-answer', composer: 'empty' },
      useCasePaths: flow,
    },
    {
      slug: 'workspace-chip',
      title: 'Remove a workspace chip',
      description:
        'A pasted workspace link follows the same rule in the message box. Under the pointer, a × takes the place of the mark, and a press removes the chip. At rest and on a phone the mark stays, so the chip still shows the state of the workspace. A chip in a sent message has no ×.',
      props: { composer: 'workspace-link-pointer' },
    },
    {
      slug: 'attached-file',
      title: 'Remove an attached file',
      description:
        'An attached file is a chip in the text too, and it follows the same rule. Under the pointer, a × takes the place of the icon of the screenshot, and a press removes the chip as one step of undo. Backspace and Delete remove the chip whole, as for a file chip, so the × takes no keyboard focus. The removal takes the file off the message and stops its upload, and undo brings back the chip with its file. On a phone each attached file keeps its icon and shows the × at the end. The draft never sends a file that its text does not show.',
      props: { composer: 'attachment-pointer' },
    },
  ],
})
