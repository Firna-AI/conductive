import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountGeneral, accountSchema } from '../../../../screens/accountState'

export const preferences = defineScreen({
  title: 'Preferences',
  description:
    'The Preferences tab of the account starts with the Favourites section: the choices that the model menu lists first, as app/model-favourites/preferences gives. The section comes first, because Preferences is the only place that adds, orders, and removes favourites. The New workspaces section follows: the model and the effort that new workspaces start with, and how New workspace opens on a computer, as the page or as a dialog over the current screen. A helper line under the choice says that a phone always opens the page, because a phone shows a dialog as a sheet that fills the screen anyway. Each change saves at once. A new account gets the dialog. An account made before 12 November 2026 keeps the page, as this screen shows.',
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
        'The user chose Dialog, and the save failed. The choice keeps Page, the saved value, so the tab never shows a choice that the account does not hold. The error under it says that the choice was not saved. Choosing Dialog again tries again.',
      props: { view: 'page', save: 'failed' },
    },
    {
      slug: 'model-menu',
      title: 'Model menu',
      description:
        'The menu of Model and effort is open, with Fast on. It lists the favourites first, then All models, Effort, and the Fast switch, as every model picker does. No favourite is marked, because none is Opus 5.5 High with Fast on. The picker sits low on the page, so the menu opens above it. New workspaces then start with fast mode on, and the trigger reads "Opus 5.5 High Fast". The Fast row shows no key here, because the key of Fast mode runs only where a session tab is shown.',
      props: { modelMenu: 'open-fast' },
    },
  ],
})
