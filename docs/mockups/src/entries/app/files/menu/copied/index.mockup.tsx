import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesMenuCopied = defineScreen({
  title: 'Path copied',
  description:
    'Cal chose Copy path in the menu of AddressForm.tsx. The menu closed, and a toast at the bottom right says "Path copied". The menu closes at the press, so a toast gives the result, as for Copy link, which says "Link copied". The clipboard holds src/app/checkout/AddressForm.tsx. The copy runs during the press, so the Mac app copies too. The focus went back to the row, and the shown tab stays as it is. On a phone, the sheet closed, and the toast spans the bottom of the screen.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'all',
    focus: 'files',
    copyPath: 'copied',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'failed',
      title: 'Copy failed',
      description:
        'The clipboard refused the path. The toast says "The path didn\'t copy. Try again." with the error mark, so Cal opens the menu again and chooses Copy path. The words follow Copy link, which says "The link didn\'t copy. Try again."',
      props: { copyPath: 'failed' },
    },
  ],
})
