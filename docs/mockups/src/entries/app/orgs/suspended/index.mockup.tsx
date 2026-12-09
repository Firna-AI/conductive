import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../../screens/WorkspaceListScreen'

export const suspendedOrgList = defineScreen({
  title: 'Suspended org',
  description:
    'Acme after the operator suspended it. Its members still open it, and its notice says that Acme is suspended, that its workspaces and settings are read-only, and where to write with questions. The notice promises no files, because a stopped disk can expire. It does not say that the cloud computers are stopped, because a stop can still run. On desktop the notice fills the main area. On a phone and in a narrow window, it is at the top of the list. Every workspace shows as stopped, and the list has no New workspace and no section menus. The org refuses each change but a leave, so the screens show no action that the app would refuse.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: { list: 'suspended', menu: 'none', palette: 'closed' },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
})
