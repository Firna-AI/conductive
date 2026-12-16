import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../../screens/AccountScreen'
import {
  accountGeneral,
  accountSchema,
} from '../../../../../screens/accountState'

export const modelFavouritesEmpty = defineScreen({
  title: 'No favourites',
  description:
    'Cal removed each favourite. The Favourites section shows no list. In its place, a muted line says "Add a favourite to show it first in the model menu." The line says what a favourite does, and Add a favourite under it is the next step. Add a favourite is on, and it opens the list of every model, as app/model-favourites/preferences/add shows. The account keeps the empty list, so the starting favourites do not come back. The model menu of each picker then starts with All models, then Effort and Fast, as app/model-favourites/no-favourites shows.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountGeneral, tab: 'preferences', favourites: 'empty' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
