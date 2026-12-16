import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesMenuChanges = defineScreen({
  title: 'Menu of a changed file',
  description:
    'In Changes, a right click on the row of AddressForm.tsx opens the same menu as in All files: Add to chat, a line, Download, a line, then Copy path. So Cal finds the same items in both lists. Download saves the file. Changes lists files only, so it has no Download as zip. Copy path copies src/app/checkout/AddressForm.tsx. For a moved file it copies the new path, because that path names the file on the branch. The menu opens no diff, so the shown tab stays as it is. On a phone, a long press on the row opens the menu as a sheet.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'changes',
    focus: 'files',
    rowMenu: 'file',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'deleted',
      title: 'Menu of a deleted file',
      description:
        'The branch deletes postcodeLookup.ts, so its menu has only Copy path, with no line: no Add to chat, and no Download. Copy path copies src/app/checkout/postcodeLookup.ts, the path that the file had. Add to chat stays out, because its chip would name a file that the branch does not hold.',
      props: { rowMenu: 'deleted' },
    },
  ],
})
