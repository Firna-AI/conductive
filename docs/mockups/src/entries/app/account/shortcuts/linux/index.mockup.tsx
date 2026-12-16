import { defineScreen } from '@mokly/mokly'
import { productName } from '../../../../../../../../src/shared/brand'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountSchema,
  accountShortcuts,
} from '../../../../../screens/accountState'

export const browserShortcutsLinux = defineScreen({
  title: 'Chrome on Linux',
  description: `The tab in a normal Chrome tab on Linux, with the keys of Windows and Linux. Windows and Linux share one keyboard in the account, so no command gets a default key for Linux alone. The app leaves to Chrome the keys that Chrome uses on Linux to select a tab or to open its address bar: Ctrl+1 to Ctrl+9, Alt+1 to Alt+9, Ctrl+L, Alt+D, and F6. It also leaves the keypad form of each digit key, such as Alt+Num 1. These keys are dimmed where a row shows them. Switch to org 1 to 9 show only dimmed keys, and the Switch to rows of the palette still reach each org. Open workspace 1 to 9 work through their second keys Alt+Shift+1 to Alt+Shift+9, and Focus the message field through Ctrl+Shift+L. Chrome also keeps Ctrl+N, Ctrl+T, Ctrl+W, Ctrl+Shift+T, Ctrl+Tab, and Ctrl+Shift+Tab, as on Windows. The lines under the search field say that every key goes to the terminal while it has the focus, and that dimmed keys work in ${productName} installed from Chrome.`,
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountShortcuts, host: 'chrome-linux' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'firefox',
      title: 'Firefox on Linux',
      description: `The tab in a normal Firefox tab on Linux. The app leaves only Alt+1 to Alt+9, their keypad forms, Ctrl+L, and Alt+D to Firefox, because Firefox has no action on Ctrl+1 to Ctrl+9 on Linux. Switch to org 1 to 9 show only dimmed keys. Open workspace 1 to 9 keep Ctrl+1 to Ctrl+9 as normal keys, beside Alt+Shift+1 to Alt+Shift+9. Firefox lets the page take Ctrl+Shift+T, so Reopen closed session shows it as a normal key. Ctrl+N, Ctrl+T, Ctrl+W, Ctrl+Tab, and Ctrl+Shift+Tab are dimmed, as in Chrome. Firefox also keeps Ctrl+Shift+P, which opens its private window, so Create PR dims it and works through Alt+Shift+P. Firefox opens its network tools on Ctrl+Shift+E, the key of Fast mode, but it lets the page take that key, so the key is not dimmed. The line under the search field says that dimmed keys work in ${productName} installed from Chrome or Edge, because Firefox installs no app on Linux.`,
      props: { host: 'firefox-linux' },
    },
  ],
})
