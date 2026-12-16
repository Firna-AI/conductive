import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const building = defineScreen({
  title: 'Building',
  description:
    'A build runs after the user chose Build computer. Its log streams in the card, and workspaces keep starting from the last good build until it finishes. The note under the log says that each build has a 60-minute limit.',
  relatedDocs: [],
  movedFrom: 'app/repository-settings/updating',
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer', build: 'building' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'waiting',
      title: 'Build that waits',
      description:
        'Cal pressed Done after he added a repository while another update of the cloud computer runs, such as the switch build of an operator. The history lists that update as a build that runs. His build waits for that update to finish, then runs, so the saved settings of Cal run. The card shows it as a build that runs, with its time from Done, and the first line of its log says "Waiting for another update of the cloud computer to finish". The tab uses only the states that it already knows, so older copies of the Mac app show the wait too. The steps of the build follow in the log when the wait ends. Workspaces keep starting from the last good build, and the note names the 60-minute limit, as for every build.',
      props: { build: 'waiting' },
    },
    {
      slug: 'switching',
      title: 'Switch build after an ended build',
      description:
        'An operator switched Acme to another account and ended the build of Cal that ran. The switch build now runs on the card, with its log, and Build computer waits. The history lists the build of Cal as failed. Workspaces keep starting from the last good build until the switch build finishes.',
      props: { build: 'switching' },
    },
  ],
})
