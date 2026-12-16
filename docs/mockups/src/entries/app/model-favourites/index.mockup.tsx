import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../screens/workspaceState'

export const modelFavourites = defineScreen({
  title: 'Model favourites',
  description:
    'The model menu of a session starts with the five favourites of the member. Each favourite is a full choice, and it shows what it runs: the model, then its effort and Fast in the muted colour, such as "Opus 5.5 Max Fast". A favourite has no name of its own, and the favourites have no heading. The menu marks the favourite that is the current choice, here Opus 5.5 High. This session runs Claude, so GPT-6.1 Sol High ends with the external link icon, because it opens a new session with the draft. A line follows, then All models, which opens a submenu with every model. A member uses a few choices most of the time, so one press picks a full choice, and a rare model stays one level down. The Effort row of the current model and the Fast switch follow, and they change the current choice. The efforts are in the submenu of Effort. The menu has no row that adds a favourite, because a member adds, orders, and removes favourites only in Preferences. Every model picker shows this menu: the composer of a session, New workspace, the default of new workspaces in Preferences, and the prompt of an automation. The child pages show the submenu, a changed effort, a favourite that an own endpoint leaves out, a menu with no favourites, the favourites of a new account, and the Favourites section of Preferences.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'picker' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
