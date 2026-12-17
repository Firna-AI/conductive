import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountGeneral,
  accountSchema,
} from '../../../../../screens/accountState'

export const preferencesModelMenu = defineScreen({
  title: 'Model menu',
  description:
    'The menu of Model and effort in the New workspaces section is open, with Fast on. It lists the favourites first, then All models, Effort, and the Fast switch, as every model picker does. No favourite is marked, because none is Opus 5.5 High with Fast on. The picker sits low on the page, so the menu opens above it. New workspaces then start with fast mode on, and the trigger reads "Opus 5.5 High Fast". The saved default is the choice of the same picker, so it carries fast mode too. The Fast row shows no key here, because the key of Fast mode runs only where a session tab is shown.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountGeneral, tab: 'preferences', modelMenu: 'open-fast' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
