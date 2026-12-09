import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const modelFavouritesNone = defineScreen({
  title: 'No favourites',
  description:
    'Cal removed each favourite in Preferences. The menu starts with All models, which opens the submenu of every model. It lists no models at its top, because more models will come, and a flat list of every model does not scale. The Effort row of the current model and the Fast switch follow, as in a menu with favourites. No row of the menu is a favourite, so none is marked. The account keeps the empty list, so the starting favourites do not come back. A member whose every favourite the menu leaves out, such as on an own endpoint, gets the same menu. The picker of each Favourites row in Preferences shows it too, because the row sets one favourite.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'picker', favourites: 'none' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'all-models',
      title: 'No favourites, All models open',
      description:
        'The same menu with All models open. On a computer the submenu stands beside the menu, level with its first row, because All models is the first row. A phone shows the list in place of the menu, with Back at its top. The list holds every model in two groups, the Claude models and the Codex models, and marks Opus 5.5. This session runs Claude, so each Codex model ends with the external link icon.',
      props: { allModels: 'open' },
    },
  ],
})
