import { defineScreen } from '@mokly/mokly'
import { servicesWorkspace } from '../../../../../screens/servicesWorkspace'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import { workspaceStateSchema } from '../../../../../screens/workspaceState'

export const serviceResults = defineScreen({
  title: 'Results of a control',
  description:
    'The Stop of web failed. The toast names the service and gives the message of the server. web keeps running, and its menu works again, so the member can stop it again. The row shows the actual state from the report, not the state that the member asked for. A failed Restart shows its toast in the same way.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...servicesWorkspace, serviceView: 'stop-failed' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'unconfirmed',
      title: 'Unconfirmed',
      description:
        'The reply to the Stop of web was lost, so the app cannot say whether the Stop ran. The toast says that the Stop is unconfirmed. The app does not try again by itself, because a control must not run twice. The app asked for the actual state, and the list shows it: web still runs, so the member can stop it again.',
      props: { serviceView: 'unconfirmed' },
    },
    {
      slug: 'stale',
      title: 'A control for an older run',
      description:
        'Another member restarted web before this Stop arrived. The Stop named the run that this member saw, so it changed nothing. The toast says that the Stop did not run, and the list shows the new run, which started just now.',
      props: { services: 'restarted', serviceView: 'stale' },
    },
  ],
})
