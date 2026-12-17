import { defineScreen } from '@mokly/mokly'
import { ArchiveScreen, archiveSchema } from '../../../screens/ArchiveScreen'

export const archive = defineScreen({
  title: 'Archive',
  description:
    'Cal archived Checkout address autocomplete on 5 November, after its merge. Archive stopped its cloud computer at once, with no check and no question. The workspace sits in the open Archived group at the end of the list, and its chat is read-only. The bar in place of the composer gives the last day of Restore, 19 November, and says that the workspace leaves the list on that day. The app deletes the cloud computer on that day, also when the provider keeps a stopped disk longer. Restore puts the workspace back in its section, with its files and sessions. Every member of Acme sees Restore, because Restore deletes nothing. Only the owner of the workspace and the admins of the org see Archive. The right column of a desktop keeps only the pull request, and a phone shows only the chat. The child pages show the toast just after Archive, the Archived group, a Restore, an archive whose unresolved create request can still hold a cloud computer, an archive after the delete of its cloud computer, and a workspace that left the list after its 14 days.',
  relatedDocs: [],
  propSchema: archiveSchema,
  props: { view: 'archived' },
  render: (props, context) => (
    <ArchiveScreen state={props} viewport={context.viewport} />
  ),
})
