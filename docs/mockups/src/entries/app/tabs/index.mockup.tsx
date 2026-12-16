import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const tabs = defineScreen({
  title: 'Move tabs',
  description:
    'The user drags the useAddressAutocomplete.ts tab between the two sessions. The tab lifts under the pointer as a raised card, a faint copy stays where it was, and a line shows where it lands. The drag looks like the drag of a workspace row, so every drag in the app looks the same. The line takes no space, so no tab moves during the drag. Address autocomplete stays the shown tab. On a phone, a long press lifts Debounce lookups, and the line marks its place until the finger moves it.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, tabRow: 'drag' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'moved',
      title: 'After the move',
      description:
        'The useAddressAutocomplete.ts tab now sits between the two sessions. Then + started a new session, and its tab opened at the end of the row as the shown tab. Every new tab, a session or a file, opens at the end of the row. A phone shows only the sessions, in the same order. The saved view keeps the order, so it stays after a reload and on the other devices of the user.',
      props: { tab: 'new-session', tabRow: 'moved' },
    },
    {
      slug: 'full',
      title: 'A full row',
      description:
        'The row has more tabs than fit. The tabs shrink to their minimum width, and the row scrolls sideways, with no scrollbar. A vertical turn of the mouse wheel scrolls the row sideways too. The new session at the end of the row shows, so the row scrolled to it. A fade marks the start of the row, where it clips tabs. On a phone, the session tabs shrink to their icons, and the row scrolls in the same way. During a drag, the pointer near an end scrolls the row, so a drop can reach every place.',
      props: { tab: 'new-session', tabRow: 'full' },
    },
    {
      slug: 'menu',
      title: 'Tab menu',
      description:
        'A right click on the Address autocomplete tab opens its menu: Rename session, a line, Copy link, Copy concise transcript, and Copy full transcript, a line, Move left and Move right, a line, then Close other tabs and Close tabs to the right. Copy link copies the link of the session, and a toast says “Link copied”. It is the first tab, so Move left is off. Move left and Move right let a user who does not drag move the tab one place. Close other tabs closes every tab but it, as in a browser, and it is off when the row holds only that tab. Close tabs to the right closes every tab after it, as in a browser, and it is off on the last tab. The menu of a kept file or diff tab has Copy path, then Move left and Move right, then Close other tabs and Close tabs to the right. In a read-only workspace, the menu of a session tab holds only the copy items, and the menu of a file or diff tab holds only Copy path. On a phone, a long press that ends without a move opens the same menu as a sheet. The Copy a transcript page shows the toast after a copy, and the menu of an archived workspace. The Temporary tab page shows the menu of the temporary tab, which leads with Keep open.',
      props: { tab: 'new-session', tabRow: 'opened', overlay: 'tab-menu' },
    },
    {
      slug: 'rename',
      title: 'Rename a session',
      description:
        'The user chose Rename session in the menu of the Address autocomplete tab, which does not show. In the app, the menu is the one way to rename a session. That tab now holds the rename field, with its title selected, so typing replaces it. The field opens in that tab, so the chat does not change. The border of the field marks the tab, and only New session, the shown tab, is filled. On a phone, the field shows in the same tab of the phone row. The row scrolls so that the field is in view, and a fade marks the end that clips tabs.',
      props: { tab: 'new-session', tabRow: 'rename' },
    },
  ],
})
