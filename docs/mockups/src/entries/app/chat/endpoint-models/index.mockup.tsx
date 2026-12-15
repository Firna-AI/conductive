import { defineScreen } from '@mokly/mokly'
import { proxyOnlyModel, typedModel } from '../../../../fixtures/modelLists'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const chatEndpointModels = defineScreen({
  title: 'Models on an own endpoint',
  description: `The Claude login of Cal runs on Cal's proxy, whose model list names claude-opus-5-5, claude-sonnet-5-5, and ${proxyOnlyModel}, and not Fable 5.1. In a session of Cal, Cal writes the next message, opens the picker, opens All models, and opens Claude. The submenu shows Opus 5.5 and Sonnet 5.5 with the labels of the operator, then ${proxyOnlyModel} by its model ID, because the operator does not list it. Fable 5.1 is missing, and the menu leaves out the favourite Fable 5.1 Low too, as app/model-favourites/endpoint shows. A phone shows the models of Claude in place of the menu.`,
  rationale:
    'OpenCode decision 4 F, which the user proposed and chose on 15 December 2026: on an own endpoint login, the picker offers each model of the endpoint list, or the models that the owner saved with the login, as app/account/model-list shows. It replaces option G of decision 10 of the own endpoint plan, which hid each model of the app that the list does not name and offered no model of the endpoint. A model that the operator also lists keeps its label and its efforts. Each other model shows its model ID, and runs at its default effort, so its Effort says Default, as the typed variant shows. The Claude program can run such a model less well. On an org login, every picker follows the list of the org endpoint, from decision 3 A of the org logins plan, as the org variant shows. The picker of a session keeps its current model, also when the list no longer names it, as the not-served variant shows. A favourite on a model that the picker does not offer stays saved, and the menu leaves it out, from a design call of 20 November 2026 of the model favourites.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: {
    ...readyWorkspace,
    composer: 'picker-unlisted',
    allModels: 'claude',
  },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'not-served',
      title: 'Model not served',
      description:
        'The session of Cal runs on Fable 5.1, which Cal chose while the list of the proxy still named it. Cal sent the next message on that model. The proxy no longer serves it, so the turn stopped before any work. The notice says "The endpoint of this login does not serve claude-fable-5-1. Choose another model." It names the model ID and no host. The picker still shows Fable 5.1, the model of the turn, because a session keeps its current model. Try again sends the same message again on that model, for example after Cal adds the model to the endpoint.',
      rationale:
        'Every member sees the same chat, so the failure names the missing model ID for every member, also for a member whose picker offers other models. The chat window never shows the host of an endpoint, as decision 5 says since 10 November 2026, so the failure names the model and not the host. The words follow the other failures of a turn, such as "The selected model is unavailable. Choose another model.": what failed, then one action. The ID is the exact name that the endpoint did not serve.',
      props: { composer: 'empty', conversation: 'model-not-served' },
    },
    {
      slug: 'typed',
      title: 'Typed model not served',
      description: `Cal typed ${typedModel} into the model list of his Claude login, because the list of the proxy does not name it, as app/account/model-list/typed shows. The session of Cal runs on it, and the picker shows the model ID with Default, its one effort. Cal sent the next message on that model. The proxy does not serve it, so the turn stopped before any work. The notice says "The endpoint of this login does not serve ${typedModel}. Choose another model." It names the model ID and no host, as for a model that the list no longer names.`,
      rationale:
        'The design call "The model list of a login" of 15 December 2026: a typed model ID that the endpoint does not serve fails in its turn, with the cause that names the model ID, as decision 5 of the own endpoint plan says. The app cannot check a typed ID before the turn, because the list of the endpoint does not name it. A model that the operator does not list runs at its default effort, so its effort shows as Default, and never as None, because None means thinking off.',
      props: { composer: 'empty', conversation: 'typed-not-served' },
    },
    {
      slug: 'member',
      title: 'Model not served, for a member',
      description:
        'Priya, a member of Acme, opens the session of Cal after the turn that stopped on Fable 5.1. The bar says "Cal\'s login", and the notice says the same as for Cal: "The endpoint of this login does not serve claude-fable-5-1. Choose another model." It names no host.',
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
        'Address autocomplete runs on the Claude login of Acme, whose gateway lists Opus 5.5 and Sonnet 5.5, and not Fable 5.1, as app/org-settings/agents/endpoint-models shows. Priya, a member of Acme, writes the next message, opens the picker, and opens All models. The bar says "Acme\'s login". All models lists the agents, and a press on Claude shows Opus 5.5 and Sonnet 5.5, without Fable 5.1. The menu leaves out her favourite Fable 5.1 Low too.',
      rationale:
        'The user chose decision 3 A of the org logins plan on 16 November 2026: each picker of a session or a new session on the org login follows the last model list of the org endpoint, as the picker of the owner of a personal endpoint does. Under OpenCode decision 4 F, that picker offers the models of the list. So every member picks only models that the endpoint lists, and a turn does not fail on a model that the list leaves out. Only an admin sees Refresh, on the Agents tab of the org settings. A session keeps its current model, also when the list no longer names it. The automation form does the same, as app/automations/automation/new/org-models shows. The favourites menu is part of each picker, so it leaves out each favourite on a model that the list does not name, from a design call of 20 November 2026 of the model favourites.',
      props: { composer: 'picker-unlisted', viewer: 'member', login: 'org' },
    },
  ],
})
