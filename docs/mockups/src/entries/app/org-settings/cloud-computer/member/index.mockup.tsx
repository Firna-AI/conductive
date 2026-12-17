import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const computerMember = defineScreen({
  title: 'Seen by a member',
  description:
    'Priya, a member who is not an admin, sees the last build and its history, both scripts as text, and the names of the environment variables with the Secret mark of each secret one. The tab has no Build computer, no Save script, and no Add variable. No variable can be changed or deleted, and no mark has a switch. The intro says that only an admin can change the computer, because a change reaches every new cloud computer of the org. Priya sees the Secret marks, because the app hides only those values in agent output and start logs.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'computer', viewer: 'member' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'repositories-changed',
      title: 'Repositories changed, seen by a member',
      description:
        'Priya opens the tab after the build of acme/admin-dashboard failed. The title of the notice under the intro says that the last build failed. Its body says that acme/admin-dashboard is ready after a build succeeds, and that an admin can try the build again. The notice and the card have no Try again.',
      props: { repositoryChange: 'added', build: 'failed' },
    },
  ],
})
