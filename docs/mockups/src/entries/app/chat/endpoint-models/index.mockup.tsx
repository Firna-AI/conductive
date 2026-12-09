import { defineScreen } from '@mokly/mokly'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const chatEndpointModels = defineScreen({
  title: 'Models on an own endpoint',
  description:
    "The pickers of the owner of a personal endpoint hide each model that its endpoint does not list. The Claude login of Cal runs on Cal's proxy, whose model list does not name Fable 5.1, as app/account/endpoint-models shows. In a session of Cal, Cal writes the next message, opens the picker, and opens All models. In All models, the Claude group shows Opus 5.5 and Sonnet 5.5, without Fable 5.1. The Codex group keeps both of its models, because the list names every Codex model of the app. The menu leaves out the favourite Fable 5.1 Low too, as app/model-favourites/endpoint shows. A phone shows All models in place of the menu. The picker keeps the models of the app, and it gets no models from the endpoint.",
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'picker-unlisted', allModels: 'open' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'not-served',
      title: 'Model not served',
      description:
        'The pickers of the owner of a personal endpoint hide each model that its endpoint does not list. The session of Cal runs on Fable 5.1, which Cal chose while the list of the proxy still named it. Cal sent the next message on that model. The proxy no longer serves it, so the turn stopped before any work. The notice says "The endpoint of this login does not serve claude-fable-5-1. Choose another model." It names the model ID and no host, because the chat never shows the host of an endpoint. The picker still shows Fable 5.1, the model of the turn, because a session keeps its current model. Try again sends the same message again on that model, for example after Cal adds the model to the endpoint.',
      props: { composer: 'empty', conversation: 'model-not-served' },
    },
    {
      slug: 'member',
      title: 'Model not served, for a member',
      description:
        'The pickers of the owner of a personal endpoint hide each model that its endpoint does not list. Priya, a member of Acme, opens the session of Cal after the turn that stopped. The bar says "Cal\'s login", and the notice says the same as for Cal: "The endpoint of this login does not serve claude-fable-5-1. Choose another model." It names no host. The picker of Priya hides no model, because only the pickers of the owner of a login follow its list, and only Cal sees that list.',
      props: {
        composer: 'empty',
        conversation: 'model-not-served',
        viewer: 'member',
      },
    },
    {
      slug: 'org',
      title: 'Models of the org endpoint',
      description:
        'Address autocomplete runs on the Claude login of Acme, whose gateway does not list Fable 5.1, as app/org-settings/agents/endpoint-models shows. Priya, a member of Acme, writes the next message, opens the picker, and opens All models. The bar says "Acme\'s login". In All models, the Claude group shows Opus 5.5 and Sonnet 5.5, without Fable 5.1. The Codex group keeps both of its models. The menu leaves out her favourite Fable 5.1 Low too. Each picker on the org login follows the list of the org endpoint, so every member picks only models that the endpoint lists.',
      props: { composer: 'picker-unlisted', viewer: 'member', login: 'org' },
    },
  ],
})
