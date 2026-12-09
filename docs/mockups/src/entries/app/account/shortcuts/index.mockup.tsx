import { defineScreen } from '@mokly/mokly'
import { productName } from '../../../../../../../src/shared/brand'
import { AccountScreen } from '../../../../screens/AccountScreen'
import {
  accountSchema,
  accountShortcuts,
} from '../../../../screens/accountState'

export const browserShortcuts = defineScreen({
  title: 'Keyboard shortcuts',
  description: `The Keyboard shortcuts tab of the account in a normal Chrome tab on a Mac, after General and Preferences. A search field at the top finds a row by its words. The lines under it say that keys without ⌘ go to the terminal while it has the focus, and that dimmed keys work in the Mac app or in ${productName} installed from Chrome. Chrome keeps ⌘N, ⌘T, ⌘W, ⇧⌘T, ⌃Tab, ⌃⇧Tab, ⇧⌘[, ⇧⌘], ⌥⌘←, and ⌥⌘→ in a tab, and the app leaves ⌘1 to ⌘9 and ⌘L to Chrome. Each of those keys is dimmed: an outline with dashes, no fill, and muted text. A kept key and a key left to Chrome look the same, because neither runs a command in this tab. The second keys show as normal keys, such as ⌥⌘N for New workspace, ⌥⌘1 for Open workspace 1, and ⇧⌘L for Focus the message field. A press on a dimmed key still records new keys in its place. Send feedback follows Create org, with ⌥⌘F. Restore workspace follows Archive workspace without a shortcut, so its row shows Add shortcut, and Copy link follows it with ⇧⌘C. The actions of the pull request bar follow Next workspace that needs input: Create PR with ⇧⌘P and ⌥⇧⌘P, Fix checks with ⌥⌘X, Commit and push with ⇧⌘Y, Merge PR with ⇧⌘M, and Open PR on GitHub with ⇧⌘G. Fix checks uses ⌥⌘X, because Firefox switches the text direction of a text field on ⇧⌘X. Resolve conflicts, Address review, and Continue after merge show Add shortcut. In the Chat group, Fast mode follows Next effort level, with ⇧⌘E. Next effort level uses ⌃⌘/, because macOS opens the Help menu on ⇧⌘/. Stop the agent uses ⌃⌘⌫, because ⇧⌘⌫ deletes to the start of the line in a text field. The Chat group ends with Copy concise transcript, with ⌥⌘C, and Copy full transcript, with Add shortcut. Chrome keeps none of these keys, so none is dimmed. Hide or show the sidebar has ⌘B and [, and Hide or show the right column has ⌥⌘B and ]. Back, Forward, Paste and match style, and the Mac app group show only in the Mac app. The fixed Open the menu of a focused tab ends the Navigation group, and the Text group lists the text keys of a Mac, with the keys that move or delete by word or by line in one row each.`,
  relatedDocs: [],
  propSchema: accountSchema,
  props: accountShortcuts,
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
