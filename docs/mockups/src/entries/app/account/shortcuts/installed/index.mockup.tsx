import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountSchema,
  accountShortcuts,
} from '../../../../../screens/accountState'

export const browserShortcutsInstalled = defineScreen({
  title: 'Installed app',
  description:
    'The tab in the app that Chrome installs on a Mac. The installed app gives the page every key, so no key is dimmed, and the line about dimmed keys is gone. ⌘N, ⌘T, ⌘W, ⌘1 to ⌘9, and ⌘L work here, beside their second keys. Back, Forward, and the Mac app group still show only in the Mac app.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountShortcuts, host: 'installed-mac' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
