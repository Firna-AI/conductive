import { defineScreen } from '@mokly/mokly'
import {
  CommandPaletteScreen,
  commandPaletteSchema,
} from '../../../../screens/CommandPaletteScreen'

export const paletteSearch = defineScreen({
  title: 'Search',
  description:
    'Cal types "check". Checkout address autocomplete is the first result, and Enter opens it. An archived workspace matches too, in its own group after the other results. A search looks at the name, the label of the number, the branch, and the repository of each workspace. It ignores case, and each word of the query must match.',
  relatedDocs: [],
  propSchema: commandPaletteSchema,
  props: { over: 'list', view: 'search' },
  useCasePaths: ['user-flows/open-workspace-from-palette'],
  render: (props, context) => (
    <CommandPaletteScreen state={props} viewport={context.viewport} />
  ),
})
