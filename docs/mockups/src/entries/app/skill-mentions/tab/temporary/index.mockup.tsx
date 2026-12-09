import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const skillTabTemporary = defineScreen({
  title: 'Temporary skill tab',
  description:
    'Before, a press on README.md in All files opened it in the temporary tab, and + then started a new session, whose tab opened after it. Now Cal pressed the chip plans in Address autocomplete. The skill opens in the temporary tab, in the place of README.md, before Untitled, and README.md leaves the row. A skill and a file share the temporary tab, because a press on a chip is a quick look. The next press on a file, a diff, or another skill replaces the skill in the same way. While the skill tab shows, Escape closes it, as its Close does. On a phone, the skill takes the place of README.md as the page of the Files tab.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    conversation: 'skill-answer',
    focus: 'files',
    tab: 'skill',
    temporary: 'replaced',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'kept',
      title: 'Keep it, then press a file',
      description:
        'Cal double-clicked the temporary skill tab, so it is a kept tab: its title is upright, and it stays in its place. Keep open in its tab menu keeps it too. A double-click on a chip keeps no tab, because a chip in the message field takes a double-click for its text. Then a press on README.md in All files opened it in a new temporary tab, at the end of the row. On a phone, README.md opens as the page of the Files tab, and a phone keeps no skill tab.',
      props: { files: 'all', tab: 'markdown', temporary: 'skill-kept' },
    },
    {
      slug: 'return',
      title: 'Back to the kept skill',
      description:
        'After README.md opened in the temporary tab, Cal selected the kept skill tab plans. The skill shows, and it stays a kept tab with an upright title, in its place. README.md stays the temporary tab after it, with its title in italics, and the next press on a file, a diff, or another skill replaces README.md. A press on the chip plans shows the same tab. On a phone, the skill shows as the page of the Files tab.',
      props: { files: 'all', tab: 'skill', temporary: 'skill-shown' },
    },
    {
      slug: 'menu',
      title: 'Tab menu of the temporary skill tab',
      description:
        'Cal hid the sidebar, and a right click on the temporary skill tab opens its menu: Keep open, a line, Move left and Move right, a line, then Close other tabs and Close tabs to the right. The tab stands between two tabs, so both moves and both closes are on. Keep open makes it a kept tab, with an upright title, in the same place. The menu has no Copy path, because a skill has no path. The menu of a kept skill tab has the moves and the closes only. Shift+F10 and the Menu key on the focused tab open the same menu. Keep open comes first, so a keyboard user or a screen-reader user can keep the tab. A phone row shows no skill tabs, so a phone opens no menu for it.',
      props: { overlay: 'tab-menu', sidebar: 'hidden' },
    },
  ],
})
