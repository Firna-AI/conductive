import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const firstBuildComputer = defineScreen({
  title: 'First build',
  description:
    'The Cloud computer tab of Firna, the new org of the sign-up, while its first build runs. Create org started the build with the two repositories of Firna. Its log streams in the card. The build starts from the software image, which already holds the software of the cloud computer, so the log goes from the repositories to the install script. The note under it says that workspaces start from this build when it finishes, with the 60-minute limit. The install script and the startup script are empty, and Firna has no environment variables and no skills repository yet, as for every new org. The Skills field at the end shows its placeholder.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer', org: 'new', build: 'building' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'failed',
      title: 'First build failed',
      description:
        'The first build of Firna failed when the app saved its image, after it loaded the repositories and ran the empty install script. The card shows the message that the app saved for the build, the end of its log, and Try again. The app does not retry a failed build by itself. No note names a build that workspaces still start from, because Firna has none, and the history lists the failed build. The Settings link in the sidebar shows a dot.',
      props: { build: 'failed' },
    },
    {
      slug: 'no-build',
      title: 'No build yet',
      description:
        'Firna has repositories but no build, such as after a first build that did not start. The card says No build yet, with Build computer, and says that workspaces start from the first build. Create org still succeeds when the first build cannot start, so the tab offers Build computer.',
      props: { build: 'none' },
    },
    {
      slug: 'script-changed',
      title: 'Script saved during the first build',
      description:
        'Cal saved an install script while the first build of Firna runs. The field shows the saved script, and the notice under it says that one more build runs it when this build succeeds. The notice has no Build computer, because that build starts by itself. A build runs the settings that it started with, so one more build follows. The notice names a build that succeeds, because Try again after a failed first build already builds the current settings.',
      props: { script: 'changed' },
    },
  ],
})
