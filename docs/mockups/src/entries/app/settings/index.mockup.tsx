import { defineScreen } from '@mokly/mokly'
import { SettingsListScreen } from '../../../screens/SettingsListScreen'

export const settings = defineScreen({
  title: 'Settings',
  description:
    'The first screen of Settings on a phone: the Account group with General, Agents, Preferences, Keyboard shortcuts, and Stats, then the Acme group with General, Repositories, Cloud computer, Agents, Skills, Secrets, and Members. Each row opens its tab as a screen of its own, because the two columns of the Settings dialog do not fit a phone. Settings is the way back, as app/account/agents shows. The Account row of the org switcher opens this screen. A desktop has no list screen, so the address opens Account › General in the Settings dialog, as app/account shows.',
  relatedDocs: [],
  render: (_props, context) => (
    <SettingsListScreen viewport={context.viewport} />
  ),
})
