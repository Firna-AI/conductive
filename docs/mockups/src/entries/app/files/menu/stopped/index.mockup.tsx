import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const filesMenuStopped = defineScreen({
  title: 'While the cloud computer is stopped',
  description:
    'The cloud computer of the workspace stopped, so its bar takes the place of the message field, and All files keeps the list that it saved. A right click on AddressForm.tsx opens a menu with only Copy path, with no line. Add to chat stays out, because no message field can take the chip. Download stays out, because only a running cloud computer can send the file. The same holds while another bar of the cloud computer takes the place of the field, such as after a failed start. On a phone, the sheet has only Copy path.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    sandbox: 'stopped',
    banner: 'checks-failed',
    files: 'all',
    focus: 'files',
    rowMenu: 'file',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
