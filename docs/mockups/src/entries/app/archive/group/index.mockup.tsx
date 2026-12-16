import { defineScreen } from '@mokly/mokly'
import { ArchiveScreen, archiveSchema } from '../../../../screens/ArchiveScreen'

export const archiveGroup = defineScreen({
  title: 'Archived group',
  description:
    'Cal opened the Archived group at the end of the list. It holds the workspaces of the last 14 days, the last archived first. The pointer is over Checkout address autocomplete, and Restore covers its time, so the row does not move. Checkout page redesign and Black Friday banner offer Restore on hover too. Postcode lookup for the shipping and billing forms left the list after its 14 days, so the group has no row for it, as app/archive/removed shows. A phone has no pointer, so its rows show their times. A row opens its workspace, whose bar offers Restore. Restore on the row puts the workspace back in its section without opening it.',
  relatedDocs: [],
  propSchema: archiveSchema,
  props: { view: 'group' },
  render: (props, context) => (
    <ArchiveScreen state={props} viewport={context.viewport} />
  ),
})
