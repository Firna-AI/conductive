import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../../screens/WorkspaceListScreen'

export const mergeQueueCannotJoin = defineScreen({
  title: 'A row that cannot join',
  description:
    'Cal drags Fix flaky cart test over the group. Its pull request targets release/2026.11, and the queue of acme/storefront merges into main, so the row cannot join. The queue takes the dashed outline of the zone in the neutral colour, with no fill and no drop line, and names the reason after its rows: "It targets release/2026.11. The queue merges into main." The lifted row floats under the words, and a faint copy stays in Checkout. A drop there changes nothing, and the row goes back to its place. The queue names the reason, so a drop never fails without one. On a phone a long press lifts the row, and the queue at the top of the list page shows the same words.',
  relatedDocs: ['docs/protocol/merge-queue-in-the-app.md'],
  propSchema: workspaceListSchema,
  props: {
    list: 'workspaces',
    menu: 'none',
    palette: 'closed',
    mergeQueue: 'refused-branch',
  },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'write-access',
      title: 'Without write access',
      description:
        'Priya, a member with read access to acme/storefront, drags Fix flaky cart test over the group. Its pull request targets main, but only a member with write access changes the queue, so the queue names that: "You need write access to acme/storefront." She sees the queue, as every member does. The queue asks for write access, because Merge already needs it.',
      props: { mergeQueue: 'refused-access' },
    },
  ],
})
