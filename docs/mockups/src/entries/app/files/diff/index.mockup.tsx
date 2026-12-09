import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  largeBranchState,
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const filesDiff = defineScreen({
  title: 'Diff preview',
  description:
    'A press on AddressForm.tsx in Changes opened its diff against the default branch in the temporary tab, at the end of the row. Its title shows in italics, and the next press on a file or a diff replaces it. useAddressAutocomplete.ts stays open as a kept tab, with an upright title. The diff opens with Git\'s hunks. Each gap of hidden lines has buttons on the `@@` row of the hunk under it: "Show all 7 lines" above the first hunk, and "Show 20 more lines down" and "Show 20 more lines up" in the 28 lines between the hunks. The 21 lines below the last hunk have their own row with "Show 20 more lines down". The header has Expand all, which shows the whole file.',
  rationale:
    'Moved here from a saved state of the Files page, with the same path, so that page shows only its canonical screen. The user chose option B of decision 284 on 11 November 2026: a press on a changed file opens its diff in the temporary tab, as a press in All files opens a file. The Temporary tab page shows the next press and the ways to keep the tab.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'changes',
    focus: 'files',
    tab: 'diff',
    temporary: 'opened',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'some-lines',
      title: 'Some lines shown in a gap',
      description:
        'After one press on "Show 20 more lines up" in the gap between the hunks. The 20 lines over the second hunk show as unchanged lines, with the old and the new line numbers and their syntax colours. The `@@` row keeps its text above them. 8 lines still hide, so the row has one button, "Show all 8 lines". The header still has Expand all.',
      rationale:
        'Cal chose option C of decision 1 on 9 December 2026: each gap of the diff gets buttons that show its hidden lines, and one control shows the whole file. Each press shows 20 more lines, as on GitHub and GitLab, and a gap of 20 lines or fewer has one "Show all" button. The row keeps its place at the hidden lines, so a second press continues there.',
      props: { diffLines: 'some-lines' },
    },
    {
      slug: 'whole-file',
      title: 'Whole file shown',
      description:
        "After Expand all in the header: every line of AddressForm.tsx shows, with the changed lines in their colours. Each row goes when its whole gap shows, so no `@@` row and no gap button is left. The control in the header reads Collapse, which returns to Git's hunks.",
      rationale:
        'Cal chose option C of decision 1 on 9 December 2026, with one control that shows the whole file beside the gap buttons. The control reads Collapse when every gap shows, so the same place in the header returns to the short view. A phone shows the icon alone, with the same spoken name, so the path keeps its room.',
      props: { diffLines: 'whole-file' },
    },
    {
      slug: 'limited',
      title: 'Beside limited lists',
      description:
        'The same diff in a large branch, whose Changes lists 1,000 of its 2,243 changed files. The right column keeps the limited Changes, with the row of AddressForm.tsx marked and the notice under the summary. Each file link of the screen opens the limited page of its file or list: the rows and the tabs of the lists, the file tabs, and the chips of the chat. On a phone, the back link opens the limited Changes, and the Files tab opens the limited All files. The Checks tab and the other views of the workspace keep their standard pages.',
      rationale:
        'Runner file report limits keep the same lists while the member opens a file, from decision M4 = F, which Cal chose on 20 November 2026, and items 1 F, 2 B, and 3 A of 23 November 2026. One table of limited pages, which `ScreenLink` reads on a limited screen, sends each file link to its limited page. So no link drops back to the complete lists, as review finding 6 of 23 November 2026 asked.',
      props: { ...largeBranchState },
    },
  ],
})
