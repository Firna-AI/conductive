import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../../screens/orgSettingsState'

export const repositoriesChanged = defineScreen({
  title: 'Repositories changed',
  description:
    'Cal added acme/admin-dashboard on the Repositories tab and selected Done, which started a build. The notice under the intro says that acme/admin-dashboard is ready after the build, with a spinner and no button. On this tab the repository notice never has a button, also for an admin, because the build card under it has the same action. The notice shows only once the org has a cloud computer, because the notices of the first build cover the time before it. The card shows the build that runs, with its log. The install script did not change, so its notice does not show.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: {
    ...acmeSettings,
    tab: 'computer',
    repositoryChange: 'added',
    build: 'building',
  },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'build-failed',
      title: 'Newest build failed',
      description:
        'The build of acme/admin-dashboard failed. The title of the notice says that the last build failed. Its body says that acme/admin-dashboard is ready after a build succeeds. It has no button, because the card under it has the same action. The card under it shows the saved message, the end of the log, and Try again.',
      props: { build: 'failed' },
    },
    {
      slug: 'no-build',
      title: 'Added repository waits for a build',
      description:
        'Cal added acme/admin-dashboard, and its build did not start. The notice says that acme/admin-dashboard is ready after the next build. It has no button, because the card under it offers Build computer. The history stays closed while a change waits.',
      props: { repositoryChange: 'added', build: 'ready' },
    },
    {
      slug: 'with-script',
      title: 'Repositories and install script changed',
      description:
        'Cal removed acme/marketing-site and took its line out of the install script. Neither starts a build. The repository notice under the intro says that acme/marketing-site leaves at the next build, without a button, because the card has the same action. The notice under the install script says that the script changed, with Build computer. The card has its own Build computer, and both start the same build.',
      props: { repositoryChange: 'removed', build: 'ready', script: 'changed' },
    },
  ],
})
