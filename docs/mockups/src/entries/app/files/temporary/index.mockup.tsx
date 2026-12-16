import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const filesTemporary = defineScreen({
  title: 'Temporary tab',
  description:
    'The user pressed README.md in All files, so it opens in the temporary tab at the end of the row. The app has one temporary tab, so a glance at a file leaves no tab that the user must close. Its title shows in italics, and nothing else on the tab changes. The next press on a file, a diff, or a skill replaces it, as app/skill-mentions/tab/temporary shows. While it shows, Escape closes it, as its Close does, unless a menu, a dialog, a drag, or a text field takes the key. useAddressAutocomplete.ts is a kept tab, so its title stays upright. A screen reader hears "README.md, temporary", because the italics carry the state only for the eye. The word comes after the name, so the name still starts with the file. On a phone, README.md opens as a page of the Files tab, because a phone row shows no file tabs.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    banner: 'checks-failed',
    files: 'all',
    focus: 'files',
    tab: 'markdown',
    temporary: 'opened',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'replaced',
      title: 'Another file replaces it',
      description:
        'Then + started a new session, whose tab opened at the end of the row, after README.md. Now the user pressed AddressForm.tsx in Changes. Its diff opens in the temporary tab, in the place of README.md, before Untitled, and README.md leaves the row. The diff keeps that place, because only a new tab opens at the end of the row. A press on a file that has a tab shows that tab, and the temporary tab stays as it is. On a phone, the diff takes the place of README.md as the page of the Files tab.',
      props: { files: 'changes', tab: 'diff', temporary: 'replaced' },
    },
    {
      slug: 'kept',
      title: 'Keep it, then press another file',
      description:
        'The user double-clicked the temporary README.md tab, so it is a kept tab: its title is upright, and it stays in its place. A double-click on its row in All files keeps it too. The second click of a double-click opens nothing again, and it selects no text. Then a press on AddressForm.tsx in Changes opened its diff in a new temporary tab, at the end of the row. On a phone, the diff opens as the page of the Files tab, and a phone keeps no file tab.',
      props: { files: 'changes', tab: 'diff', temporary: 'kept' },
    },
    {
      slug: 'menu',
      title: 'Tab menu of the temporary tab',
      description:
        'A right click on the temporary AddressForm.tsx tab opens its menu: Keep open, a line, Copy path, a line, Move left and Move right, a line, then Close other tabs and Close tabs to the right. The tab stands between two tabs, so both moves and both closes are on. Keep open makes it a kept tab, with an upright title, in the same place. So a keyboard user and a screen-reader user can keep a tab, and the tab shows nothing new. Keep open has the icon of a bookmark with a check, because a pin names the pinned tabs of a browser. Copy path copies src/app/checkout/AddressForm.tsx, as Copy path in the menu of its row does, and a toast says "Path copied". Shift+F10 and the Menu key on the focused tab open the same menu. The menu of a kept file or diff tab has Copy path, a line, Move left and Move right, a line, then Close other tabs and Close tabs to the right. A phone row shows no file tabs, so a phone opens no menu for the temporary tab.',
      props: {
        files: 'changes',
        tab: 'diff',
        temporary: 'replaced',
        overlay: 'tab-menu',
      },
    },
    {
      slug: 'drag',
      title: 'Move the temporary tab',
      description:
        'The user drags the temporary README.md tab between the two sessions. The lifted copy and the faint copy at its place keep the italic title, and a line shows where it lands. When the drop changes its place, the tab becomes a kept tab, and its title turns upright. A move shows that the user wants the file at that place, so it keeps the tab. Move left and Move right keep the tab too. A drag that Escape cancels, or that ends in the same place, keeps it temporary. A phone row shows no file tabs, so a phone shows README.md in its Files tab.',
      props: { tabRow: 'drag' },
    },
  ],
})
