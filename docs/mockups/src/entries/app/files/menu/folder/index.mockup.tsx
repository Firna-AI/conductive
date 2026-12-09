import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesMenuFolder = defineScreen({
  title: 'Menu of a folder',
  description:
    'A right click on the checkout folder, src/app/checkout, opens the same menu, with Download as zip in place of Download: Add to chat, a line, Download as zip, a line, then Copy path. Add to chat puts the folder chip @src/app/checkout/ in the message field, with a final slash, as a pick from the list of @ writes it. The message field reads a mention that ends with a slash as a folder. Download as zip saves checkout.zip, with each file and folder that All files lists in the folder. A toast says "Zipping checkout…" with Cancel until the zip saves, then "Downloaded checkout.zip". The browser builds the zip from the download of each file. So the zip leaves out a file whose name hides a secret value or that passes the read limit, and its toast says how many it left out. Copy path copies src/app/checkout, with no final slash, as the tree holds it. The right click leaves the folder open. On a phone, the sheet has the name checkout as its title.',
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
