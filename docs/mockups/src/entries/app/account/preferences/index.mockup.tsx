import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountGeneral, accountSchema } from '../../../../screens/accountState'

export const preferences = defineScreen({
  title: 'Preferences',
  description:
    'The Preferences tab of the account starts with the Favourites section: the choices that the model menu lists first, as app/model-favourites/preferences gives. The New workspaces section follows: the model and the effort that new workspaces start with, and how New workspace opens on a computer, as the page or as a dialog over the current screen. A helper line under the choice says that a phone always opens the page. The Merge queue section comes last: Model and effort of the sessions that the merge queue starts to resolve a rebase conflict. It reads "Same as default model", as for a new account, with a helper line under it. app/account/preferences/merge-queue-model shows a saved model and the way back. Each change saves at once. A new account gets the dialog. An account made before 12 November 2026 keeps the page, as this screen shows.',
  rationale:
    'The user asked for a Preferences screen in the user settings on 8 November 2026, with a choice to open New workspace as a dialog. The user chose option B of decision 142 of PR #73: the New workspaces section moves here from General, so all the settings of new workspaces sit together. The choice belongs to the account, so it follows the user to each browser and to the Mac app. A phone shows a dialog as a sheet that fills the screen, as the page already does, so a phone always opens the page. On 12 November 2026 the user asked for the dialog as the default for new users, so an existing account keeps the page that it had. On 20 November 2026 the user chose A of decision 2 of the model favourites: Preferences is the only place that adds, orders, and removes favourites, so the Favourites section comes first here. Cal chose E of decision 1 of the merge queue restack model on 10 December 2026: each member chooses the model of the restack sessions of the merge queue here. The orchestrator gave it its own Merge queue section after New workspaces on 10 December 2026, because New workspaces says how you start new workspaces, and this setting does not start a workspace.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountGeneral, tab: 'preferences' },
  useCasePaths: ['user-flows/create-workspace-dialog'],
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'not-saved',
      title: 'Not saved',
      description:
        'The user chose Dialog, and the save failed. The choice keeps Page, the saved value, and the error under it says that the choice was not saved. Choosing Dialog again tries again.',
      rationale:
        'Each change saves at once, as Model and effort does, so the section has no Save. A failed save keeps the saved choice, so the tab never shows a choice that the account does not hold.',
      props: { view: 'page', save: 'failed' },
    },
    {
      slug: 'model-menu',
      title: 'Model menu',
      description:
        'The menu of Model and effort is open, with Fast on. It lists the favourites first, then All models, Effort, and the Fast switch, as every model picker does. No favourite is marked, because none is Opus 5.5 High with Fast on. The picker sits low on the page, so the menu opens above it. New workspaces then start with fast mode on, and the trigger reads "Opus 5.5 High Fast". The Fast row shows no key here.',
      rationale:
        'The saved default is the choice of the same picker, so it carries fast mode too (fast mode decision 255). The key of Fast mode runs only where a session tab is shown (fast mode decision 258), so the row shows no key. The default of new workspaces shows the favourites menu as each model picker does, from the design calls of 16 November 2026 of the model favourites, so a pick of a favourite sets the whole default. A menu opens on the side of its picker with more room, as app/chat/menu-placement says.',
      props: { modelMenu: 'open-fast' },
    },
  ],
})
