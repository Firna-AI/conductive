import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  largeBranchState,
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesDiffLimited = defineScreen({
  title: 'Diff beside limited lists',
  description:
    'The same diff in a large branch, whose Changes lists 1,000 of its 2,243 changed files. The right column keeps the limited Changes, with the row of AddressForm.tsx marked and the notice under the summary. Each file link of the screen opens the limited page of its file or list: the rows and the tabs of the lists, the file tabs, and the chips of the chat. On a phone, the back link opens the limited Changes, and the Files tab opens the limited All files. The Checks tab and the other views of the workspace keep their standard pages.',
  rationale:
    'Moved here from a saved state of the diff page, with the same path, so that page shows only its canonical screen beside its child pages. Runner file report limits keep the same lists while the member opens a file, from decision M4 = F, which Cal chose on 20 November 2026, and items 1 F, 2 B, and 3 A of 23 November 2026. One table of limited pages, which `ScreenLink` reads on a limited screen, sends each file link to its limited page. So no link drops back to the complete lists, as review finding 6 of 23 November 2026 asked.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    ...largeBranchState,
    files: 'changes',
    focus: 'files',
    tab: 'diff',
    temporary: 'opened',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
