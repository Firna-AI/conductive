import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../../screens/WorkspaceListScreen'

export const mergeQueueStack = defineScreen({
  title: 'Member stack',
  description:
    'Saved carts (#490) stacks on Checkout address autocomplete (#482), because Cal started it from that branch. The two pull requests are a member stack, so they hold places 2 and 3 together. Their rows look like the other entries, with no outline of their own, because the line already joins every entry of the stack. Apple Pay button, place 4, rebases onto #490, the top of the member stack, so a light runs around its green mark. Add to merge queue on Saved carts first adds Checkout address autocomplete, in stack order.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: {
    list: 'workspaces',
    menu: 'none',
    palette: 'closed',
    mergeQueue: 'stack',
  },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'drag',
      title: 'Drag the stack',
      description:
        'Cal drags Checkout address autocomplete to place 1. The whole unit moves: the lifted row shows +1 for Saved carts over the edge of a second card, both rows of the unit stay faint in their place with their part of the line, and the drop line falls above Upgrade to Next.js 16, never between the two rows of the unit. On a phone a long press lifts the row in the same way. A re-order rebuilds the GitHub stack, and a merge waits until the queue prepares the units that are first in the new order.',
      props: { mergeQueue: 'stack-drag' },
    },
  ],
})
