import { defineScreen } from '@mokly/mokly'
import {
  CommandPaletteScreen,
  commandPaletteSchema,
} from '../../../../../screens/CommandPaletteScreen'

export const paletteNoResults = defineScreen({
  title: 'No results',
  description:
    'Nothing in Acme matches "refund". The palette says so, and names what a search looks at.',
  propSchema: commandPaletteSchema,
  props: { over: 'list', view: 'no-results' },
  render: (props, context) => (
    <CommandPaletteScreen state={props} viewport={context.viewport} />
  ),
})
