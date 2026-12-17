import { defineScreen } from '@mokly/mokly'
import {
  CommandPaletteScreen,
  commandPaletteSchema,
} from '../../../../screens/CommandPaletteScreen'

export const paletteNumberSearch = defineScreen({
  title: 'Search by number',
  description:
    'Cal types "W-395", the label that a teammate wrote in a message. Checkout address autocomplete is the only result, and its row shows W-395 before the name. Enter opens it. "395" alone finds the same row. A row shows the label only when the query matches it, so the other rows keep the layout of the list.',
  relatedDocs: [],
  propSchema: commandPaletteSchema,
  props: { over: 'list', view: 'number' },
  render: (props, context) => (
    <CommandPaletteScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'number-part',
      title: 'Part of a number',
      description:
        'Cal types "39". Each workspace whose label holds 39 matches, and each row shows its label before the name, so Cal can tell the rows apart. The archived Checkout page redesign, W-393, matches too, in its own group after the others.',
      props: { view: 'number-part' },
    },
  ],
})
