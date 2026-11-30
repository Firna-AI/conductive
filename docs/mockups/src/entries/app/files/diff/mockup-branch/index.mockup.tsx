import { defineScreen } from '@mokly/mokly'
import { mockupBranchState } from '../../../../../mockupBranch'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesDiffMockupBranch = defineScreen({
  title: 'Diff beside the changes of the mockup branch',
  description:
    'The same diff of AddressForm.tsx on the branch that changed the mockup of the checkout too. A press on its row in Changes, or on its chip in the chat, opens it from each page of that branch. The right column keeps the Changes of that branch: six files, with the row of AddressForm.tsx marked. AddressForm.tsx is a code file, so the header has no switch. The Changes tab, and the back link on a phone, open the Changes of the same branch.',
  rationale:
    'Review finding 8 of 30 November 2026 found that the row and the chip of AddressForm.tsx opened the diff of the five-file branch from the pages of this branch, so the count of Changes dropped to five. The table of src/mockupBranch.ts now sends each link to the diff to this page, as the table of limited lists sends it to app/files/diff/limited for a large branch.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    ...mockupBranchState,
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
