import { defineScreen } from '@mokly/mokly'
import { proxyOnlyModel, typedModel } from '../../../../../fixtures/modelLists'
import { WorkspaceScreen } from '../../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../../screens/workspaceState'

export const chatSavedModelList = defineScreen({
  title: 'Models of a saved model list',
  description: `Cal saved a model list with his Claude login on his proxy: claude-opus-5-5, ${proxyOnlyModel}, and ${typedModel}, as app/account/model-list/saved shows. In a session of Cal, Cal writes the next message, opens the picker, opens All models, and opens Claude. The submenu offers exactly the saved models: Opus 5.5 with the label of the operator, then ${proxyOnlyModel} and ${typedModel} by their model IDs. Sonnet 5.5 and Fable 5.1 are missing, because the list leaves them out, and the menu leaves out the favourites on them too. A phone shows the models of Claude in place of the menu.`,
  rationale:
    'The design call "The model list of a login" of the OpenCode plan, from 15 December 2026: when the model list of a login holds models, the picker offers exactly those models, and the endpoint list only suggests models in the field. A model that the operator also lists keeps its label and its efforts. Each other model runs at its default effort, so its Effort says Default. A favourite on a model that the picker does not offer stays saved, and the menu leaves it out, as for a model that the endpoint list does not name.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    composer: 'picker-unlisted',
    allModels: 'claude',
    modelList: 'saved',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
})
