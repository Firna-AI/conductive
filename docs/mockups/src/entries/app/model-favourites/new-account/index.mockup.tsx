import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const modelFavouritesNewAccount = defineScreen({
  title: 'A new account',
  description:
    'The menu of a member who never changed the favourites. It lists the starting favourites: Opus 5.5 High, the app default, then Opus 5.5 Max, Sonnet 5.5 Medium, GPT-6.1 Sol High, and GPT-6 Astra Medium. Fast is off in each of them. Each agent gets a deep and a quicker choice. The deployment setting CONDUCTIVE_STARTING_FAVOURITES gives this list, so every account that never changed its favourites gets it, also after a change of the setting. The saved default of a member does not join the list. The two Codex favourites open a new session in this Claude session. Preferences lists the same five, and the first change there saves the favourites of the account. A new account starts with favourites, so the menu is useful before the member sets any.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'picker', favourites: 'starting' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
