import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../screens/NewWorkspaceScreen'

export const newWorkspaceAllModels = defineScreen({
  title: 'All models',
  description:
    'New workspace with the model menu open, and All models open in it. On a computer the submenu stands beside the menu, level with its row, as in a session. A phone has no room for a submenu beside the menu, so it shows the list in place of the menu, with Back at its top, in the same box above the picker. Back shows the menu again. The list holds every model in two groups, the Claude models and the Codex models, and it marks Opus 5.5, the model of the first message. The workspace has no session yet, so no model shows the external link icon. Each other model picker opens its menu in the same way on a phone: the default of new workspaces in Preferences, an automation, and each Favourites row.',
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, modelMenu: 'all-models' },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
