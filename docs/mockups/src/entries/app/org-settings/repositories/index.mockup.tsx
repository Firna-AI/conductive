import { defineScreen } from '@mokly/mokly'
import { OrgSettingsScreen } from '../../../../screens/OrgSettingsScreen'
import {
  acmeSettings,
  orgSettingsSchema,
} from '../../../../screens/orgSettingsState'

export const repositories = defineScreen({
  title: 'Repositories',
  description:
    'The repositories that the org bundles into its cloud computer. The tab lists only the chosen repositories, in the order of the org, with Edit, because the whole list of a GitHub account is long and hides the chosen ones. The first one, acme/storefront, shows Default: new workspaces and automations start in it. Each row of an admin has a drag handle and a row menu. Done starts a build of the computer when the edit added a repository, not at each add, because an admin can add many repositories in one edit. An added repository goes to the end of the order. A removed one leaves at the next build. The order page shows a move, and Remove in the row menu, which asks first.',
  relatedDocs: [],
  propSchema: orgSettingsSchema,
  props: { ...acmeSettings, tab: 'repositories' },
  render: (props, context) => (
    <OrgSettingsScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'building',
      title: 'Build after an add',
      description:
        'Cal added acme/admin-dashboard and selected Done, which started a build. The notice above the list says that acme/admin-dashboard is ready after the build, with a spinner. It has no button, because the build runs by itself. The words say "the build", not "this build", because an add during a build waits, and the app starts one more build when that build succeeds. The list shows acme/admin-dashboard with the other chosen repositories.',
      props: { repositoryChange: 'added', build: 'building' },
    },
    {
      slug: 'build-failed',
      title: 'Newest build failed',
      description:
        'The build of acme/admin-dashboard failed, and no build runs. The title of the notice says that the last build failed. Its body says that acme/admin-dashboard is ready after a build succeeds, with Try again, because a failed build gets no automatic retry. Try again builds the current choice. The Settings link in the sidebar shows a dot.',
      props: { repositoryChange: 'added', build: 'failed' },
    },
    {
      slug: 'unsaved-add',
      title: 'Edit, add before Done',
      description:
        'Cal selected Edit and added acme/admin-dashboard, so its row shows Added. Done has not saved the edit yet. The notice above the list says to select Done to add acme/admin-dashboard and start a build. It has no button, so no build starts before Done. So an admin who adds many repositories gets one build, and leaving the tab without Done saves nothing.',
      props: { repositoryView: 'edit-added' },
    },
    {
      slug: 'removed',
      title: 'Edit, removal waits for a build',
      description:
        'Cal removed acme/marketing-site in an earlier edit, and Done saved the removal. Cal selected Edit again, so the tab lists every repository that the GitHub App reaches, by name, with search, Add, Remove, and Done. Edit has no moves, because its list is not in the order of the org. The row of acme/marketing-site offers Add again. A removal starts no build, so the notice says that acme/marketing-site leaves at the next build, with Build computer. Until then, the repository only leaves an unused folder in new workspaces. New workspace no longer offers it. Edit has no Cancel, because leaving the tab without Done saves nothing.',
      props: { repositoryChange: 'removed', repositoryView: 'edit' },
    },
    {
      slug: 'member',
      title: 'Seen by a member',
      description:
        'Priya, a member who is not an admin, sees the chosen repositories of Acme in the order of the org, with Default on the first one, and without Edit, drag handles, row menus, search, Add, and Remove. One line says that only an admin can change them, because a change reaches every new cloud computer of the org. The build of acme/admin-dashboard failed, so the title of the notice says that the last build failed. Its body says that acme/admin-dashboard is ready after a build succeeds, and that an admin can try the build again. The notice has no button.',
      props: { viewer: 'member', repositoryChange: 'added', build: 'failed' },
    },
  ],
})
