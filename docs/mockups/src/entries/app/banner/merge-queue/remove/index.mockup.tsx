import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  checksWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const bannerMergeQueueRemove = defineScreen({
  title: 'Remove from queue',
  description:
    'Cal pressed Remove from queue on Checkout address autocomplete, place 3 of 3. The question says #482 loses its place and targets main. Adding it again puts it at the end of the queue. The bar asks first, because the entry loses its place. Remove confirms, and Cancel keeps the entry. On a phone the question opens as a sheet.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...checksWorkspace,
    banner: 'checks-running',
    queue: 'upper',
    overlay: 'remove-from-queue',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'stack',
      title: 'Lower entry of a member stack',
      description:
        'Checkout address autocomplete is the lower entry of a member stack with Saved carts (#490). The question says #482 targets main and Saved carts leaves the queue too, because a member stack moves as one unit.',
      props: { banner: 'ready-to-merge', queue: 'stack' },
    },
  ],
})
