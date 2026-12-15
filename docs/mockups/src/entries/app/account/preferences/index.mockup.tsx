import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountGeneral, accountSchema } from '../../../../screens/accountState'

export const preferences = defineScreen({
  title: 'Preferences',
  description:
    'The Preferences tab of the account starts with the Favourites section: the choices that the model menu lists first, as app/model-favourites/preferences gives. The New workspaces section follows: the model and the effort that new workspaces start with, and how New workspace opens on a computer, as the page or as a dialog over the current screen. A helper line under the choice says that a phone always opens the page. The Merge queue section comes last: Model and effort of the sessions that the merge queue starts to rebase the pull requests that the member added. It reads "Same as default model", as for a new account, with a helper line under it. Each change saves at once. The child pages show a failed save of the choice of how New workspace opens, the open menu of the picker of New workspaces with Fast on, and the merge queue model with a saved model, its menu, and a failed save. A new account gets the dialog. An account made before 12 November 2026 keeps the page, as this screen shows.',
  rationale:
    'The user asked for a Preferences screen in the user settings on 8 November 2026, with a choice to open New workspace as a dialog. The user chose option B of decision 142 of PR #73: the New workspaces section moves here from General, so all the settings of new workspaces sit together. The choice belongs to the account, so it follows the user to each browser and to the Mac app. A phone shows a dialog as a sheet that fills the screen, as the page already does, so a phone always opens the page. On 12 November 2026 the user asked for the dialog as the default for new users, so an existing account keeps the page that it had. On 20 November 2026 the user chose A of decision 2 of the model favourites: Preferences is the only place that adds, orders, and removes favourites, so the Favourites section comes first here. Cal chose E of decision 1 of the merge queue restack model on 10 December 2026: each member chooses the model of the restack sessions of the merge queue here. The orchestrator gave it its own Merge queue section after New workspaces on 10 December 2026, because New workspaces says how you start new workspaces, and this setting does not start a workspace. Its saved states moved to child pages with the same paths, so this page shows only its canonical screen.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountGeneral, tab: 'preferences' },
  useCasePaths: ['user-flows/create-workspace-dialog'],
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
