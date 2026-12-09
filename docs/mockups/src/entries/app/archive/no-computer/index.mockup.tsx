import { defineScreen } from '@mokly/mokly'
import { ArchiveScreen, archiveSchema } from '../../../../screens/ArchiveScreen'

export const archiveNoComputer = defineScreen({
  title: 'Without a cloud computer',
  description:
    'Checkout address autocomplete, archived on 5 November, as it shows after the app deleted the cloud computer of an archived workspace. That happens, for example, after a failed first start. Nothing is left to bring back, so the bar offers no Restore. The bar says that the cloud computer is deleted and that the chat is read-only, and it gives the day when the workspace leaves the list, 19 November. Until then the row stays in the open Archived group, without Restore, and the palette offers no Restore workspace. The bar says that the cloud computer is deleted only after a confirmed delete. Until then, while a create or a delete of its cloud computer is still open, it uses the words of app/archive/pending.',
  relatedDocs: [],
  propSchema: archiveSchema,
  props: { view: 'no-computer' },
  render: (props, context) => (
    <ArchiveScreen state={props} viewport={context.viewport} />
  ),
})
