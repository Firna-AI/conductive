import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountSchema,
  accountShortcuts,
} from '../../../../../screens/accountState'

export const browserShortcutsSearch = defineScreen({
  title: 'Search',
  description:
    'A search for “tab” in a normal Chrome tab on a Mac. Previous tab, Next tab, Close tab, and Reopen closed session show their dimmed keys beside their second keys. A dimmed key keeps its look in a search, so the rows that a person finds show where each key works. The fixed Close the temporary tab and Open the menu of a focused tab follow them. New session matches by its words, and Switch the palette tab by its label. On a phone, each row puts its shortcuts on a line under its label.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountShortcuts, shortcutSearch: 'found' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'no-match',
      title: 'No match',
      description:
        'A search for “theme” matches no row, because the app has no theme command. The tab says so in place of the groups, and suggests the name of a command, such as Close tab.',
      props: { shortcutSearch: 'no-match' },
    },
  ],
})
