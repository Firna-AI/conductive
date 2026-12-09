import { defineScreen } from '@mokly/mokly'
import { servicesWorkspace } from '../../../../../screens/servicesWorkspace'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import { workspaceStateSchema } from '../../../../../screens/workspaceState'

const flows = ['user-flows/stop-a-service', 'user-flows/restart-a-service']

export const serviceMenu = defineScreen({
  title: 'The menu of a service',
  description:
    'The menu button of web opened its menu: Restart, then Stop in the danger colour. Restart comes first, because it is the common repair of a dev server. On desktop the menu opens below its button, and the row keeps the fill of a hover. A phone shows the menu as a sheet with the name of the service. Restart runs at once. Stop asks first. Stop is off while a service does not run. Every member who can use Restart in the header can use Restart and Stop here, also on a service that another member started.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...servicesWorkspace, serviceView: 'menu' },
  useCasePaths: flows,
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'read-only',
      title: 'Read-only controls',
      description:
        'The viewer may read the workspace but may not restart its software, so the header shows its state as plain text. The rows keep their ports and Show log, and have no menu, so no row offers Restart or Stop. The source of each row stays the same, and it gives the viewer no rights.',
      props: { services: 'read-only', serviceView: 'none' },
    },
  ],
})
