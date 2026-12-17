import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const buildFailed = defineScreen({
  title: 'Build failed',
  description:
    'The install script failed. The card shows the message that the app saved for the build, the end of the log, and Try again. Workspaces still start from the last good build, and the Settings link in the sidebar shows a dot.',
  relatedDocs: [],
  movedFrom: 'app/repository-settings/update-failed',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer', build: 'failed' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'time-limit',
      title: 'Build time limit',
      description:
        'The app stopped the build at its 60-minute limit, because a postinstall script watched its files and never ended. The card says "Failed after 1h 00m", and its saved message names the limit. The end of the log shows the step that did not end. Try again builds the computer again, and workspaces still start from the last good build.',
      props: { build: 'time-limit' },
    },
    {
      slug: 'ended',
      title: 'Build that an update stopped',
      description:
        'Firna has no good build yet. An operator ended its first build for another update of the cloud computer. Firna has no good image to copy, so no switch build follows. The card shows the failed build with its saved message, "Another update of the cloud computer stopped this build. Try again.", the end of its log, and Try again. The message names no provider and no switch, because user-facing text never names a provider. It uses the words of the waiting build, so Try again reads as the next step. The Settings link in the sidebar shows a dot. In an org with a good build, the switch build follows on the card, as app/org-settings/cloud-computer/building/switching shows.',
      props: { build: 'ended', org: 'new' },
    },
  ],
})
