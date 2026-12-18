import { defineScreen } from '@mokly/mokly'
import {
  CommandPaletteScreen,
  commandPaletteSchema,
} from '../../../../screens/CommandPaletteScreen'

export const paletteSettings = defineScreen({
  title: 'Settings tab',
  description:
    'The seven tabs of the settings of Acme, then the sections of Account settings, which every org shares: Sign-in, GitHub, Agents, Favourites, New workspaces, and Keyboard shortcuts. Each row opens its page. Favourites and New workspaces open the Preferences tab, which holds them in this order. Repositories shows ⌥⌘A, and Keyboard shortcuts shows ⌥⌘/. Each setting also has search words that its row does not show, such as env for Cloud computer. Keyboard shortcuts belongs to the account, because the shortcuts follow the account in every browser.',
  relatedDocs: [],
  propSchema: commandPaletteSchema,
  props: { over: 'list', view: 'settings' },
  render: (props, context) => (
    <CommandPaletteScreen state={props} viewport={context.viewport} />
  ),
})
