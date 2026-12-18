import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const backgroundLimit = defineScreen({
  title: 'Background work at the time limit',
  description:
    'The member asked the agent to merge its pull request when the checks pass. The agent opened pull request #482, watched its checks with a command in the background, and ended its reply. The turn waited for that work, and the checks still ran at the time limit. So the turn ends as finished, with "Background work stopped at the time limit" above its duration and its files. The line names no number for the limit, because the member cannot change it. The time limit stopped the watch of the checks, so its line in the folded work ends with Stopped. The bar still shows the checks that run, and the composer is ready.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'background-limit',
    banner: 'checks-running',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'waiting',
      title: 'While background work runs',
      description:
        'The agent ended its reply, and its watch of the checks still runs. The turn stays open and shows as any running turn: its work, its answer, Working with the time since the turn started, and Stop before Dictate and Send.',
      props: { conversation: 'background-waiting' },
    },
  ],
})
