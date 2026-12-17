import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const files = defineScreen({
  title: 'Files',
  description:
    'All files: every file of the branch as a tree, in the right column. A small square marks each added or modified file. A press on a file opens it in the temporary tab of the centre column, which the next press replaces, and a double-click on its row keeps the tab. The right column holds the lists, and the centre column shows the content, so a file reads at full width beside the chat. All files, Changes, and Checks are links, so each view has its own address. The child pages show Changes, the tabs of a code file, a Markdown file, a diff, an image, and an HTML file, the temporary tab, the menu of a row, and All files of a large branch, which leaves out entries.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'all',
    focus: 'files',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
