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
  rationale:
    'The user chose option C of decision 128 on 8 November 2026: each whole build and refresh has a 60-minute limit from its start, and the app tells the user of the limit. The note keeps the limit out of the head of the card, beside the build that workspaces use. Moved here from a saved state of the Cloud computer page, with the same path, so that page shows only its canonical screen.',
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
        'Cal pressed Done after he added a repository while another update of the cloud computer runs, such as the switch build of an operator. The history lists that update as a build that runs. His build waits for that update to finish, then runs. The card shows it as a build that runs, with its time from Done, and the first line of its log says "Waiting for another update of the cloud computer to finish". The steps of the build follow in the log when the wait ends. Workspaces keep starting from the last good build, and the note names the 60-minute limit, as for every build.',
      rationale:
        'A design call of 8 December 2026 keeps the rule that a build of an admin during a switch build waits until the switch build ends, so that the saved settings of the admin run. Under switch decision 5 A of 8 December 2026, members also see the switch build, as any build. The tab shows the wait with the states that it knows, a build that runs, so that older copies of the Mac app show it too. The log already names each step as it starts, so the wait is its first step. The words name no provider and no switch.',
      props: { build: 'waiting' },
    },
    {
      slug: 'switching',
      title: 'Switch build after an ended build',
      description:
        'An operator switched Acme to another account and ended the build of Cal that ran. The switch build now runs on the card, with its log, and Build computer waits. The history lists the build of Cal as failed. Workspaces keep starting from the last good build until the switch build finishes.',
      rationale:
        'Under switch decision 3 D of 20 November 2026, the switch question can end a build of the org, and the switch build then starts at once. Under switch decision 5 A of 8 December 2026, members see the switch build as any build, so the newest build on the card is the switch build. The words name no provider and no switch.',
      props: { build: 'switching' },
    },
  ],
})
