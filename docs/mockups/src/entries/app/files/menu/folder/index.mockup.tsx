import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesMenuFolder = defineScreen({
  title: 'Menu of a folder',
  description:
    'A right click on the checkout folder, src/app/checkout, opens the same menu, with Download as zip in place of Download: Add to chat, a line, Download as zip, a line, then Copy path. Add to chat puts the folder chip @src/app/checkout/ in the message field, with a final slash, as a pick from the list of @ writes it. Download as zip saves checkout.zip, with each file and folder that All files lists in the folder. A toast says "Zipping checkout…" with Cancel until the zip saves, then "Downloaded checkout.zip". Copy path copies src/app/checkout, with no final slash. The right click leaves the folder open. On a phone, the sheet has the name checkout as its title.',
  rationale:
    'Decision 1 of the file row menu change gives the menu to the folder rows too, so a member can copy or mention a folder as a file. A design call of 16 November 2026 copies a folder path with no final slash, as the tree holds it. The chip keeps its final slash, because the message field reads a mention that ends with a slash as a folder. Only a press on the row opens or closes a folder. On 8 December 2026 the user asked for Download as zip on a folder row, as decision 5 of the file row menu change. The browser builds the zip from the download of each file, so the zip leaves out a file whose name hides a secret value or that is over the read limit, and its toast says how many files it left out.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'all',
    focus: 'files',
    rowMenu: 'folder',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
