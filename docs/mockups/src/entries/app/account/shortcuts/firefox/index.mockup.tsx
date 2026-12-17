import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountSchema,
  accountShortcuts,
} from '../../../../../screens/accountState'

export const browserShortcutsFirefox = defineScreen({
  title: 'Firefox on a Mac',
  description:
    'The tab in a normal Firefox tab on a Mac. Firefox keeps ⌥⌘↑ and ⌥⌘↓, which switch its tabs, so Previous workspace and Next workspace dim them and keep ⌃⌘↑ and ⌃⌘↓. Firefox also keeps ⇧⌘P, which opens its private window, so Create PR dims it and keeps ⌥⇧⌘P. Firefox lets the page take ⇧⌘T, so Reopen closed session shows it as a normal key. The other dimmed keys are those of Chrome. Firefox installs no app on a Mac, so the line under the search field says that dimmed keys work in the Mac app.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountShortcuts, host: 'firefox-mac' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
