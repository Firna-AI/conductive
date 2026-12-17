import { defineScreen } from '@mokly/mokly'
import { ArchiveScreen, archiveSchema } from '../../../../screens/ArchiveScreen'

export const archiveRestored = defineScreen({
  title: 'Restored',
  description:
    'Cal pressed Restore. Checkout address autocomplete is back in Checkout, at its place, with its files and sessions. Its cloud computer stays stopped, so the bar offers Resume, as for each stopped workspace. Restore starts nothing by itself, because Resume already gives the cloud computer a fresh workspace token and fresh env values. The merged pull request offers Archive again.',
  relatedDocs: [],
  propSchema: archiveSchema,
  props: { view: 'restored' },
  render: (props, context) => (
    <ArchiveScreen state={props} viewport={context.viewport} />
  ),
})
