import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const filesDiff = defineScreen({
  title: 'Diff preview',
  description:
    'A press on AddressForm.tsx in Changes opened its diff against the default branch in the temporary tab, at the end of the row. Its title shows in italics, and the next press on a file or a diff replaces it. useAddressAutocomplete.ts stays open as a kept tab, with an upright title. AddressForm.tsx is a code file, so the header of its diff has no switch. The child pages show the diff tab of an HTML page and of a Markdown file, each with the switch between Preview and Diff, and the same diff beside the limited lists of a large branch and beside the six changed files of the branch that changed the mockup of the checkout.',
  rationale:
    'Moved here from a saved state of the Files page, with the same path, so that page shows only its canonical screen. The user chose option B of decision 284 on 11 November 2026: a press on a changed file opens its diff in the temporary tab, as a press in All files opens a file. The Temporary tab page shows the next press and the ways to keep the tab. Cal chose C of diff tab preview decision 1 on 29 November 2026: only the diff tab of a Markdown file, or of an HTML file that its file tab can preview, has the switch between Preview and Diff. A code file has no preview, and a deleted file has no file to show, so their diff tabs have no switch. The page with the limited lists moved from a saved state of this page into its own folder, with the same path, so this page shows only its canonical screen.',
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
})
