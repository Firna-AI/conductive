import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../../screens/MacAppScreen'
import { macAppSchema } from '../../../../screens/macAppState'

export const macShortcutsSearch = defineScreen({
  title: 'Search',
  description:
    'A search for “tab” keeps each row whose label or words hold the word, in its group: Previous tab, Next tab, Close tab, Reopen closed session, and the fixed Close the temporary tab and Open the menu of a focused tab in Navigation, New session in Chat, and the fixed Switch the palette tab in Menus and palette. Reopen closed session and New session match by their words, which the rows do not show. The other groups hide. Each row keeps its shortcuts and its controls, so a press on a shortcut still records new keys. The search uses the matcher of the palette, so the two searches agree. It takes no keys, because a text field cannot type ⌘ or ⌥.',
  relatedDocs: [],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'shortcuts',
    command: 'none',
    change: 'none',
    palette: 'closed',
    keyChange: 'none',
    shortcutSearch: 'found',
    shortcuts: 'default',
  },
  render: (props) => <MacAppScreen state={props} />,
  variants: [
    {
      slug: 'fixed-keys',
      title: 'Fixed keys of a focused control',
      description:
        'A search for “move” finds the fixed keys at the end of the Workspace group, Move up or down in Menus and palette, and the rows of the Text group that move by word or by line. ⌥↑ and ⌥↓ move a focused workspace in the list. The arrows move a focused divider: ← and → a divider between columns, and ↑ and ↓ the divider between the file lists and the tools. With ⇧ they move it in bigger steps, and Home and End make its panel smallest or largest. Each row shows Fixed shortcut, and its label names the control that has the focus. These keys match exactly, so ⌥⌘↑, ⌥⌘↓, and each recorded shortcut still run their commands from a focused row or divider. The recorder refuses these keys, as it refuses ⌘H.',
      props: { shortcutSearch: 'fixed' },
    },
    {
      slug: 'no-match',
      title: 'No match',
      description:
        'A search for “theme” matches no row, because the app has no theme command. The tab says so in place of the groups, and suggests the name of a command, such as Close tab, because the search takes only words, not keys.',
      props: { shortcutSearch: 'no-match' },
    },
  ],
})
