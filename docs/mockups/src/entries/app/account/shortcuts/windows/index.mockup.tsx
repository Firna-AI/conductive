import { defineScreen } from '@mokly/mokly'
import { productName } from '../../../../../../../../src/shared/brand'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountSchema,
  accountShortcuts,
} from '../../../../../screens/accountState'

export const browserShortcutsWindows = defineScreen({
  title: 'Chrome on Windows',
  description: `The tab in a normal Chrome tab on Windows, with the keys of a Windows keyboard: the chips show Ctrl, Alt, and Shift as words. Chrome keeps Ctrl+N, Ctrl+T, Ctrl+W, Ctrl+Shift+T, Ctrl+Tab, and Ctrl+Shift+Tab in a tab, and the app leaves Ctrl+1 to Ctrl+9 and Ctrl+L to Chrome, so those keys are dimmed. The lines under the search field say that every key goes to the terminal while it has the focus, and that dimmed keys work in ${productName} installed from Chrome. The lines name Chrome, because the Mac app runs only on a Mac. Alt+1 to Alt+9 switch orgs, because Windows browsers use no Alt+digit keys. Hide or show the sidebar has Ctrl+B and [. The second keys use Alt+Shift, such as Alt+Shift+N for New workspace and Alt+Shift+1 for Open workspace 1. Previous workspace and Next workspace also have Alt+Shift+PgUp and Alt+Shift+PgDn, because the Orca screen reader of Linux takes Alt+Shift with the arrows. Copy link has Ctrl+Shift+C, Create PR has Ctrl+Shift+P and Alt+Shift+P, Fix checks has Alt+Shift+X, Commit and push has Ctrl+Shift+Y, Merge PR has Ctrl+Shift+M, Open PR on GitHub has Ctrl+Shift+G, Fast mode has Ctrl+Shift+E, and Copy concise transcript has Alt+Shift+C. The Text group lists the text keys of Windows, such as Ctrl+Backspace and Alt+Backspace.`,
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountShortcuts, host: 'chrome-windows' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
