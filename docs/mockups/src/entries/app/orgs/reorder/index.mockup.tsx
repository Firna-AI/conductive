import { defineScreen } from '@mokly/mokly'
import {
  WorkspaceListScreen,
  workspaceListSchema,
} from '../../../../screens/WorkspaceListScreen'

export const reorderOrgs = defineScreen({
  title: 'Reorder orgs',
  description:
    'Cal drags Firna from the bottom of the rail to the top. The tile lifts under the pointer as a raised card, a faint copy stays where it was, and a line above Acme shows where it lands. The drag looks like the drag of a tab and of a workspace row, so every drag in the app looks the same. The line takes no space, so no tile moves during the drag. The rail names no org during the drag, because a name on hover would name the tile under the pointer, not the dragged org. Acme stays open, because a drag opens no org, and a click without a move still opens the org. Escape ends the drag, and the order stays as it was. On a phone, which has no rail, a long press lifts Firna in the org switcher, and the finger moves it to the top in the same way.',
  relatedDocs: [],
  propSchema: workspaceListSchema,
  props: {
    list: 'workspaces',
    menu: 'orgs',
    palette: 'closed',
    orgOrder: 'drag',
  },
  render: (props, context) => (
    <WorkspaceListScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'moved',
      title: 'After the move',
      description:
        'The rail after the drop: Firna, Acme, then Futex. Acme stays open. The server saves the order of Cal, so it stays after a reload, on each device, and in the Mac app. Other members see no change. The org switcher of a phone shows the orgs in the same order, and so do the org rows of the command palette. Firna is now the top org that is not deleted, so the address / opens Firna. A new org, such as one that Create org makes, goes at the end of the rail.',
      props: { orgOrder: 'moved' },
    },
    {
      slug: 'menu',
      title: 'Tile menu',
      description:
        'A right click on Firna, the first tile, opens its menu at the pointer: Move up and Move down. Firna is at the top, so Move up is off, and on the last tile Move down is off. Each item moves the tile one place, for a person who does not drag, as the tab menu has Move left and Move right. Then a screen reader hears the org name and its new place, and the focus goes back to the tile. Shift+F10 or the Menu key on a focused tile opens the same menu beside the tile, because a menu below the tile would cover the tiles that a move passes. Alt and Up or Down, with no other modifier, also move a focused tile one place, as on a workspace row, and the focus stays on it. The menu opens no org, so Acme stays open. Create org, Operator, and the account have no menu. A phone has no tile menu, so its view is the org switcher in the same order.',
      props: { orgOrder: 'menu' },
    },
    {
      slug: 'long-press',
      title: 'Long press on a phone',
      description:
        'On a phone, a long press on Futex in the org switcher lifts it. The row rises as a raised card under the finger, a faint copy stays at its place, and the line marks its place until the finger moves. Then the line follows the finger, and the release drops Futex at the line. A long press that ends without a move puts Futex back at its place and opens no menu, because the org switcher is already a sheet. On desktop, a drag lifts a tile in the same way: until the pointer reaches another place, the line marks the place of the tile, and a drop there changes nothing.',
      props: { orgOrder: 'long-press' },
    },
    {
      slug: 'suspended',
      title: 'A suspended org',
      description:
        'Acme after the operator suspended it. Its notice says that its workspaces and settings are read-only, and its tile still moves like any tile. The order of the rail belongs to the person, not to the org, so the suspension does not lock it, and other members see no change. A right click on the tile of Acme opens the same menu. Acme sits between Firna and Futex, so both items are on. On a phone, a long press lifts Acme in the org switcher, and the finger moves it like any org. Deleted orgs appear in Account settings with Restore.',
      props: { list: 'suspended', orgOrder: 'current' },
    },
  ],
})
