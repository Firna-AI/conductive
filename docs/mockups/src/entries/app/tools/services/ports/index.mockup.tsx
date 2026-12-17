import { defineScreen } from '@mokly/mokly'
import { servicesWorkspace } from '../../../../../screens/servicesWorkspace'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import { workspaceStateSchema } from '../../../../../screens/workspaceState'

export const severalPorts = defineScreen({
  title: 'A service with several ports',
  description:
    'dev runs turbo dev, which starts nine servers, so the service listens on nine ports. The third line of its row holds every port as a button, and the line wraps when the ports do not fit, so no count of ports pushes the controls out of the row. Show log and the menu keep their place at the end of the first line. Port 3000 is the port of the shown Preview tab, so its button is the current one.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...servicesWorkspace, services: 'ports' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
