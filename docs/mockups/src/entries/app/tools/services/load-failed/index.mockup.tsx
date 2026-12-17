import { defineScreen } from '@mokly/mokly'
import { servicesWorkspace } from '../../../../../screens/servicesWorkspace'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import { workspaceStateSchema } from '../../../../../screens/workspaceState'

export const servicesNotLoaded = defineScreen({
  title: 'Services not loaded',
  description:
    'The first read of the list of services failed. A later read that fails keeps the last list with no notice, as app/tools/services shows. Under Services, the notice "The services didn\'t load" gives the message of the server and Try again, which reads the list again. No service row shows, so no port leaves Servers: every detected server shows there, and the server rows and the Other port row work as before. On desktop, port 3000, whose Preview tab shows, is the current row. On a phone the list shows after "+", and the ports with an open preview leave it, as they do with no services.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...servicesWorkspace, services: 'load-failed' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
