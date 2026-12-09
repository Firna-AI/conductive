import { defineScreen } from '@mokly/mokly'
import { AccountScreen } from '../../../../screens/AccountScreen'
import { accountGeneral, accountSchema } from '../../../../screens/accountState'

export const modelFavouritesPreferences = defineScreen({
  title: 'Edit the favourites',
  description:
    'The Favourites section starts the Preferences tab of the account, above New workspaces. It lists the five favourites in the order of the menu. Each row has a handle, the picker of the favourite, and × to remove it. A favourite is a full choice, so its picker sets a model, an effort, and Fast. A drag on the handle moves a row. The picker of a row shows the menu with no favourites, which starts with All models, because the row sets one favourite. Add a favourite is off, and a line says that the menu shows five favourites at most. This section is the only place that adds, orders, and removes favourites, so the menu keeps the same rows for each choice. Each change saves at once. The child pages show Add a favourite, the section with no favourite, a hidden favourite, and a failed save.',
  relatedDocs: [],
  propSchema: accountSchema,
  props: { ...accountGeneral, tab: 'preferences' },
  render: (props, context) => (
    <AccountScreen state={props} viewport={context.viewport} />
  ),
})
