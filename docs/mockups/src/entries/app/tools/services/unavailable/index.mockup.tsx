import { defineScreen } from '@mokly/mokly'
import { servicesWorkspace } from '../../../../../screens/servicesWorkspace'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import { workspaceStateSchema } from '../../../../../screens/workspaceState'

export const unavailableServices = defineScreen({
  title: 'No services',
  description:
    'The report of the cloud computer holds no service yet. Under Services, one line asks the user to have the agent start a server as a service, and says that it keeps running after the agent replies. The line names no kind of cloud computer, so it stays true when a stop keeps the running programs in memory. Every detected server shows under Servers.',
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
      props: { services: 'unsupported' },
    },
    {
      slug: 'stopped',
      title: 'Stopped cloud computer',
      description:
        'The cloud computer stopped, and the stop ended every program, so every service ended with it. The Preview tool shows the state of the cloud computer with Resume, as the other tools do, and no list. After Resume the list is empty, until an agent or a member starts a service again. A stop that kept the running programs in memory says so instead, as app/tools/services/resume/stopped shows.',
      props: { sandbox: 'stopped', tab: 'session' },
    },
  ],
})
