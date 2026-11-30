import { defineScreen } from '@mokly/mokly'
import { mockupBranchState } from '../../../../../mockupBranch'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesDiffHtml = defineScreen({
  title: 'Diff tab of an HTML page',
  description:
    'The branch changed docs/mockups/checkout.html, a mockup of the checkout that the repository keeps as a web page: the list of address suggestions now shows under the address field. A press on its row in Changes opened its diff tab in the temporary tab, in Diff, as the diff variant shows. Preview in the switch shows the page of the file in a frame under the header, as the tab of the file shows it in Preview, with its own styles. Preview shows the file of the branch, not its old version. The header keeps the actions of the diff tab: the path with the diff icon and Download, then Reload, Expand, and Open of the page, then the changed lines, Copy, and the switch between Preview and Diff. Preview comes first in the switch, with the eye icon, and Diff has the icon of a diff. Changes lists the page after the five files of the branch, with its row marked. On a phone the diff tab shows as a page of the Files tab, with the way back to Changes. Reload and Open take a second line of its header, right above the page, and a phone has no Expand.',
  rationale:
    'Cal chose C of diff tab preview decision 1 on 29 November 2026: the diff tab of a Markdown file, or of an HTML file that its file tab can preview, gets a switch between Diff and Preview. So a member who reviews a changed page, such as a mockup that an agent wrote, sees the page from Changes. The design calls of the same day give the switch the look and the place of the switch of a file tab, with Preview first. The page comes from the files preview, with Reload, Open, and Expand, as the tab of the file has them, and both tabs of one path share the kept frame of the page, because they show the same file. The header keeps the changed lines, Copy, and Download, because the tab still names a change. The address and the saved view keep the mode, so the tab keeps Preview after a reload. Expand shows the page in its large window, as app/tools/preview-expanded/diff-html draws it, and Close shows this tab again. The marketing pictures show the Changes of five files, so only the pages of this branch list the mockup. They take its six files from one list, and each link to Changes and to the diff of AddressForm.tsx keeps that list, as the table of limited lists does for a large branch.',
  relatedDocs: ['docs/protocol/html-file-preview.md'],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'changes',
    focus: 'files',
    tab: 'diff-html-preview',
    temporary: 'opened',
    ...mockupBranchState,
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'diff',
      title: 'In Diff',
      description:
        'The same diff tab in Diff, as a press on the row of the page in Changes opens it: the unified diff of the file, with the old and the new line numbers and the colours of HTML. The change puts the list of suggestions in place of the hint under the address field, and the styles of the list in place of the style of the hint. The switch shows Diff. The header has no Reload, Expand, or Open, because no page shows.',
      rationale:
        'A diff tab opens in Diff, also from Changes, because Changes exists to review a change, as a design call of 29 November 2026 says. So a press in Changes keeps the behaviour of a diff tab from before the switch.',
      props: { tab: 'diff-html' },
    },
    {
      slug: 'changes',
      title: 'Changes of the branch',
      description:
        'The Changes of the same branch, which the back link of the diff tab opens on a phone, and the Changes tab of these pages on desktop. It lists the six changed files: the five files of Checkout address autocomplete, then docs/mockups/checkout.html. The summary and the Changes tab count all six. A press on the row of the mockup opens its diff tab in Diff, as the diff variant shows. A press on AddressForm.tsx, in its row or in its chip in the chat, opens its diff on the same branch, as app/files/diff/mockup-branch shows.',
      rationale:
        'Review finding 3 of 30 November 2026 found that the back link of the diff tab opened a Changes without the mockup. One list gives the changed files of this branch and the page of each row. One table sends each link to Changes to this page, and each link to the diff of AddressForm.tsx to its diff on this branch, while the lists show the mockup. The All files tab, the Files tab of a phone, the kept tab of useAddressAutocomplete.ts, the session tabs, and the Checks tab open their standard pages, as the Checks tab and the tools do for a large branch.',
      props: { tab: 'session', temporary: 'none' },
    },
  ],
})
