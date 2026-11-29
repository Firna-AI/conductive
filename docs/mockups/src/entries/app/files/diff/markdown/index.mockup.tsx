import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesDiffMarkdown = defineScreen({
  title: 'Diff tab of a Markdown file',
  description:
    'A press on README.md in Changes opened its diff tab in the temporary tab, in Diff. Preview in the switch shows the new text of the file, rendered, as the tab of the file shows it in Preview. The header keeps the actions of the diff tab: the path with the diff icon and Download, then the changed lines, Copy, and the switch between Preview and Diff. Preview comes first in the switch, with the eye icon, and Diff has the icon of a diff. The row of README.md is marked in Changes. On a phone the diff tab shows as a page of the Files tab, with the way back to Changes.',
  rationale:
    'Cal chose C of diff tab preview decision 1 on 29 November 2026: the diff tab of a Markdown file, or of an HTML file that its file tab can preview, gets a switch between Diff and Preview. A design call of the same day renders the new text of the diff in Preview, so Preview needs no second read, and a diff over the read limit shows the same error in both modes. In Preview the header keeps the changed lines, Copy, and Download, because the tab still names a change. A diff tab opens in Diff, as the diff variant of the HTML page shows.',
  relatedDocs: ['docs/protocol/workspace-tools.md'],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'changes',
    focus: 'files',
    tab: 'diff-markdown-preview',
    temporary: 'opened',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
