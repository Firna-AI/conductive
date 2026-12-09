import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const filesMenu = defineScreen({
  title: 'Row menu',
  description:
    'A right click on AddressForm.tsx in All files opens its menu at the pointer: Add to chat, a line, Download, a line, then Copy path. The row keeps the fill of a hover, as a tab with an open menu does, and Address autocomplete stays the shown tab. Add to chat puts the chip of the file in the message field of the session tab that Cal saw last, and shows that tab. Download saves the file, as Download in the header of its tab does. Copy path copies src/app/checkout/AddressForm.tsx, the path from the root of the repository, and a toast says "Path copied". The path has no ./, no final /, and no quotes, because the terminal and both agents start in the repository folder. Shift+F10 or the Menu key on a focused row opens the same menu below the row. Escape, Tab, or a press outside closes it, and the focus goes back to the row. A click with a modifier key, or a middle click, still opens the file in a new browser tab. A row whose label hides a secret value opens no menu, so the browser shows its own. On a phone, a long press on the row that ends with no move opens the menu as a sheet, with the name of the row as its title. The child pages show the menu of a folder and of a row of Changes, the toast after Copy path, the menu while the cloud computer is stopped, the chat after Add to chat, and the tab menu of a file in a read-only workspace.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'all',
    focus: 'files',
    rowMenu: 'file',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
