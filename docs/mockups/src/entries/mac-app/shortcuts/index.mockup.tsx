import { defineScreen } from '@mokly/mokly'
import { MacAppScreen } from '../../../screens/MacAppScreen'
import { macAppSchema } from '../../../screens/macAppState'

export const macShortcuts = defineScreen({
  title: 'Keyboard shortcuts',
  description:
    'The Keyboard shortcuts tab of the account in the Mac app, after General, Agents, and Preferences. A search field at the top finds a row by its words. The line under it says that keys without ⌘ go to the terminal while it has the focus. The tab lists each command with its shortcuts as small key chips, in the groups of Conductor. In each group, the commands that a person can change come first. A press on a shortcut records new keys in its place, + adds a shortcut, and a command without a shortcut shows Add shortcut. A command holds at most four shortcuts, so Previous tab and Next tab show no +. A fixed shortcut has no control. A fixed row among other commands shows Fixed shortcut, such as ⇧F10 and the menu key, which open the menu of a focused tab, at the end of the Navigation group, and the keys of a focused workspace row and a focused divider at the end of the Workspace group. The groups of fixed shortcuts at the end, Menus and palette, Text, and Mac app, say it once under their titles. The Text group lists the keys of the text fields of a Mac, with the keys that move or delete by word or by line in one row each, and says that the other keys that edit or move in text are fixed too. Send feedback has ⌥⌘F. Hide or show the sidebar has ⌘B and [, and Hide or show the right column has ⌥⌘B and ]. Copy link has ⇧⌘C. Open workspace 1 to 9 have ⌘1 to ⌘9 and the second keys ⌥⌘1 to ⌥⌘9, because a browser tab leaves ⌘1 to ⌘9 to the browser. The actions of the pull request bar follow Next workspace that needs input: Create PR has ⇧⌘P and the second key ⌥⇧⌘P, Fix checks ⌥⌘X, Commit and push ⇧⌘Y, Merge PR ⇧⌘M, and Open PR on GitHub ⇧⌘G. Create PR has a second key, because Firefox keeps ⇧⌘P. Fix checks avoids ⇧⌘X, because Firefox switches the text direction of a text field on it. Resolve conflicts, Address review, and Continue after merge have no shortcut. Next effort level has ⌃⌘/, Fast mode has ⇧⌘E, and Stop the agent has ⌃⌘⌫. Next effort level avoids ⇧⌘/, because macOS opens the Help menu on it. Stop the agent avoids ⇧⌘⌫, because it deletes to the start of the line in a text field. The Chat group ends with Copy concise transcript, with ⌥⌘C, and Copy full transcript, without a shortcut. ⌥⌘/ and the Keyboard shortcuts row of the palette open the tab.',
  relatedDocs: [],
  propSchema: macAppSchema,
  props: {
    window: 'window',
    page: 'shortcuts',
    command: 'none',
    change: 'none',
    palette: 'closed',
    keyChange: 'none',
    shortcutSearch: 'none',
    shortcuts: 'default',
  },
  render: (props) => <MacAppScreen state={props} />,
})
