import { defineScreen } from '@mokly/mokly'
import {
  NewWorkspaceScreen,
  newWorkspaceForm,
  newWorkspaceSchema,
} from '../../../../screens/NewWorkspaceScreen'

export const newWorkspaceAllModels = defineScreen({
  title: 'All models',
  description:
    'New workspace with the model menu open, and All models open in it. On a computer the submenu stands beside the menu, level with its row, as in a session. It lists the agents, Claude, Codex, and OpenCode, each with its mark and the arrow of the submenu of its models. Each favourite shows the mark of its agent. A phone shows the list of the agents in place of the menu, with Back at its top, in the same box above the picker. Back shows the menu again. The workspace has no session yet, so no model shows the external link icon. Each other model picker opens its menu in the same way on a phone: the default of new workspaces in Preferences, an automation, and each Favourites row.',
  rationale:
    'The user chose B of decision 5 on 22 November 2026: on a phone, the model pickers of New workspace, of the default of new workspaces, of an automation, and of each Favourites row open a menu beside the picker, as the picker of a session does, and not a sheet. So All models works as in a session, as app/model-favourites/all-models shows: the list of the agents, then the models of one agent (OpenCode decision 9 D, which the user chose on 15 December 2026). A phone has no room for a submenu beside the menu, so each level takes the place of the menu, as the user chose on 16 November 2026. The other menus, such as Restart, stay a sheet. Option A, a sheet in the mockups, option C, both forms, and option D, a sheet for every picker, were not chosen.',
  relatedDocs: [],
  propSchema: newWorkspaceSchema,
  props: { ...newWorkspaceForm, modelMenu: 'all-models' },
  render: (props, context) => (
    <NewWorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'opencode',
      title: 'OpenCode models',
      description:
        'All models with OpenCode open, in New workspace. The models of OpenCode stand beside the OpenCode row, with the search at their top, each by its model ID. A pick makes OpenCode the agent of the first session, at the default effort of the model. The workspace has no session yet, so no model shows the external link icon. A phone shows the models in place of the menu, with Back at its top and the name OpenCode under it.',
      rationale:
        'OpenCode decision 4 F: the picker offers each model of the model list of the OpenCode login, by its model ID, at its default effort. A new workspace starts its first session with the agent of the chosen model, as with Claude and Codex.',
      props: { modelMenu: 'opencode' },
    },
  ],
})
