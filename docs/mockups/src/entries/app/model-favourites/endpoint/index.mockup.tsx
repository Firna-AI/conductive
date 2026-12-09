import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const modelFavouritesEndpoint = defineScreen({
  title: 'A favourite that the endpoint leaves out',
  description:
    "The Claude login of Cal runs on Cal's proxy, whose model list does not name Fable 5.1, as app/account/endpoint-models shows. In a session of Cal, Cal writes the next message and opens the picker. The menu lists four favourites. It leaves out Fable 5.1 Low, because the pickers of Cal hide Fable 5.1, so a pick never fails on a model that the endpoint does not list. All models leaves out Fable 5.1 too, as app/chat/endpoint-models shows. The favourite stays saved, and Preferences shows it greyed, as app/model-favourites/preferences/hidden shows. A session on the org login leaves out a favourite that the org endpoint does not list in the same way.",
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'picker-unlisted' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
