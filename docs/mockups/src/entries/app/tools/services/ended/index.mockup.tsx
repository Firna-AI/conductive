import { defineScreen } from '@mokly/mokly'
import { servicesWorkspace } from '../../../../../screens/servicesWorkspace'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import { workspaceStateSchema } from '../../../../../screens/workspaceState'

export const endedServices = defineScreen({
  title: 'Ended and failed services',
  description:
    'A run that ended keeps its result in the list until a new start or a Restart, or until the cloud computer stops. seed ran to its end, so it shows Ended with exit code 0. The run of storybook failed with exit code 1, and the command of emails could not start. A failed run shows Failed in the danger colour, with an icon, so the state never depends on colour alone. The ports of an ended run leave its row. On desktop, port 6006 still has its Preview tab, so it shows under Servers by its number. Restart in the menu runs the saved command again. Nothing starts again by itself. No row offers Remove, because its result and its log show why its run ended. A new start with the same name uses that name again.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...servicesWorkspace, services: 'ended' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'memory',
      title: 'Out of memory',
      description:
        'The cloud computer ran out of memory while storybook built, so the whole service stopped. The app sets no memory limit for a service. Its row shows Failed and Out of memory. web and worker keep running. The scroll icon of the row shows the end of its log.',
      props: { services: 'memory' },
      useCasePaths: ['user-flows/read-a-failed-service-log'],
    },
  ],
})
