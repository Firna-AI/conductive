import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountGeneral, accountSchema } from '../../../../screens/accountState'

export const preferences = defineScreen({
  title: 'Preferences',
  description:
    'The Preferences tab of the account starts with the Favourites section: the choices that the model menu lists first, as app/model-favourites/preferences gives. The section comes first, because Preferences is the only place that adds, orders, and removes favourites. The New workspaces section follows: the model and the effort that new workspaces start with, and how New workspace opens on a computer, as the page or as a dialog over the current screen. A helper line under the choice says that a phone always opens the page, because a phone shows a dialog as a sheet that fills the screen anyway. The Merge queue section comes last: Model and effort of the sessions that the merge queue starts to rebase the pull requests that the member added. It has its own section, because this setting does not start a workspace. It reads "Same as default model", as for a new account, with a helper line under it. Each change saves at once. The child pages show a failed save of the choice of how New workspace opens, the open menu of the picker of New workspaces with Fast on, and the merge queue model with a saved model, its menu, and a failed save. A new account gets the dialog. An account made before 12 November 2026 keeps the page, as this screen shows.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountGeneral, tab: 'preferences' },
  useCasePaths: ['user-flows/create-workspace-dialog'],
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
