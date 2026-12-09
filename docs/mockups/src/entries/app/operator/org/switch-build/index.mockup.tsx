import { defineScreen } from '@mokly/mokly'
import {
  hexwavePage,
  OperatorOrgScreen,
  operatorOrgSchema,
} from '../../../../../screens/OperatorOrgScreen'

export const operatorOrgSwitchBuild = defineScreen({
  title: 'Switch build',
  description:
    'The switch build runs on e2b. The Provider account box gives boat, the account of Hexwave, then e2b with the time and the operator of the switch, and the state of the switch build with its time and a spinner. The box shows no log, because the operator section shows only counts, names, IDs, dates, roles, states, codes, weights, and the stop time. The line under the state says that new workspaces start on boat until the build succeeds, and names the 60-minute limit of each build. The workspaces count the switch build as a build that runs now. Stop switch asks first.',
  relatedDocs: [],
  useCasePaths: ['user-flows/switch-org-account'],
  propSchema: operatorOrgSchema,
  props: { ...hexwavePage, switch: 'building' },
  render: (props, context) => (
    <OperatorOrgScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'stop',
      title: 'Stop the switch',
      description:
        'Stop switch asks first. The switch build on e2b stops, and Hexwave stays on boat, where its new workspaces still start. After the stop, the page has no switch, and Switch account comes back. The action names the stop, not a move, because Hexwave is still on boat. A switch that waits gets the same question without the sentence about the build.',
      props: { dialog: 'stop' },
    },
    {
      slug: 'failed',
      title: 'Switch build failed',
      description:
        'The switch build failed after 10m 04s, because it got errors from e2b. The words name the cause for the operator, because the saved message of a build asks members to check a log that the operator section does not show. Hexwave stays on boat, and its new workspaces still start there. Switch account leads the box again, so that the operator can try again. Members see no failure, no Settings mark, and no Try again.',
      props: { switch: 'failed' },
    },
  ],
})
