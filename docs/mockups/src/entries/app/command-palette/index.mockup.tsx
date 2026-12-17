import { defineScreen } from '@mokly/mokly'
import {
  CommandPaletteScreen,
  commandPaletteSchema,
} from '../../../screens/CommandPaletteScreen'

export const commandPalette = defineScreen({
  title: 'Command palette',
  description:
    '⌘K, or Search under New workspace, opens one search over the app. The All tab starts with the recent workspaces, then the actions of the page, with Send feedback last, then the settings. On desktop, each action and setting with a shortcut ends with it, as small key chips: New workspace shows ⌥⌘N, because a Chrome tab keeps ⌘N, the switches to Futex and Firna show ⌃2 and ⌃3, Repositories shows ⌥⌘A, and Keyboard shortcuts shows ⌥⌘/. A workspace row shows no key, because Open workspace 1 to 9 follow the places in the list, and the palette orders the workspaces by their latest activity. The first row is highlighted, so Enter runs it, and the arrows move the highlight. On a phone the palette is a page in place of the list, and Cancel goes back.',
  relatedDocs: [],
  propSchema: commandPaletteSchema,
  props: { over: 'list', view: 'all' },
  useCasePaths: [
    'user-flows/open-workspace-from-palette',
    'user-flows/send-feedback',
  ],
  render: (props, context) => (
    <CommandPaletteScreen state={props} viewport={context.viewport} />
  ),
})
