import { defineScreen } from '@mokly/mokly'
import { servicesWorkspace } from '../../../../../screens/servicesWorkspace'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import { workspaceStateSchema } from '../../../../../screens/workspaceState'

export const unavailableServices = defineScreen({
  title: 'No services',
  description:
    'The report of the cloud computer holds no service yet. Under Services, one line asks the user to have the agent start a server as a service, and says that it keeps running after the agent replies. Every detected server shows under Servers.',
  rationale:
    'A new run of the cloud computer starts with no services after a stop that ends every program, because services decision 11 A keeps no service through such a stop. A stop that keeps the running programs in memory keeps the services, as app/tools/services/resume shows. Cal chose instabox decision 11 B on 7 December 2026: the line says that a service keeps running after the agent replies. The old line said that a service runs until the cloud computer stops, which a stop that keeps memory makes untrue. Words for each kind of cloud computer were rejected. The empty report differs from software without services, as the port list keeps no report apart from a report with no server.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...servicesWorkspace, services: 'empty' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'older-software',
      title: 'Older cloud computer software',
      description:
        'The software of the cloud computer has no services, so the Preview tool shows its servers as before, with no Services part. The workspace gets services after the automatic software update, or after a Restart in the header, which installs updates.',
      rationale:
        'Older software sends no services, and older copies of the Mac app read the port list as before. The tool then shows nothing that the software cannot do.',
      props: { services: 'unsupported' },
    },
    {
      slug: 'stopped',
      title: 'Stopped cloud computer',
      description:
        'The cloud computer stopped, and the stop ended every program, so every service ended with it. The Preview tool shows the state of the cloud computer with Resume, as the other tools do, and no list. After Resume the list is empty, until an agent or a member starts a service again. A stop that kept the running programs in memory says so instead, as app/tools/services/resume/stopped shows.',
      rationale:
        'A stop that ends every process ends each service. The workspace clears the services of the stopped run, so no row offers a service that the stop ended. A service never keeps the cloud computer running (services decision 1 B), and decision 11 A brings no service back after such a stop.',
      props: { sandbox: 'stopped', tab: 'session' },
    },
  ],
})
