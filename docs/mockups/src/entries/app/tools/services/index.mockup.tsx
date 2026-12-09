import { defineScreen } from '@mokly/mokly'
import { servicesWorkspace } from '../../../../screens/servicesWorkspace'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import { workspaceStateSchema } from '../../../../screens/workspaceState'

export const services = defineScreen({
  title: 'Services',
  description:
    'The Preview tool lists the services of the cloud computer above its servers. A service is a named server that runs outside every agent turn, until the cloud computer stops. A service never keeps the cloud computer running, and a preview of it adds no time. Each row shows the exact name, the program and its folder, the ports, the state, the time of the start, and where the service started: the session whose agent started it, or Local command. The source is context, not proof of the person who started the service, and it gives no right. The row shows the program, not the full command, so its env vars stay in the cloud computer. The rows follow the order of their names, so a row keeps its place after a Restart. web runs next dev on port 3000, the port of the shown Preview tab, so its port is the current one. storybook runs in packages/ui, from a terminal. worker listens on no port, and it stays in the list. A port opens its preview. The scroll icon shows the log, and the menu holds Restart and Stop. Show log stays outside the menu, because every reader of the workspace can read the log, while Restart and Stop follow the rule of Restart in the header. The servers that no service runs follow under Servers. On a phone the list shows after "+", under the tabs of the open previews. The child pages show ended and failed runs, the empty and unavailable lists, a list that did not load, the menu, Stop, Restart, the results of a control, and the log.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: servicesWorkspace,
  useCasePaths: ['user-flows/stop-a-service', 'user-flows/restart-a-service'],
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
