import { defineScreen } from '@mokly/mokly'
import { modelSearches, openCodeModels } from '../../../../fixtures/modelLists'
import { WorkspaceScreen } from '../../../../screens/WorkspaceScreen'
import {
  readyWorkspace,
  workspaceStateSchema,
} from '../../../../screens/workspaceState'

export const modelFavouritesAllModels = defineScreen({
  title: 'All models',
  description:
    'All models is open. On a computer its submenu stands beside the menu, level with its row. It lists the agents, Claude, Codex, and OpenCode, each with its mark and the arrow of its submenu. Each favourite of the menu shows the mark of its agent too: CL for Claude and CX for Codex. The menu marks Opus 5.5 High, the current choice. A phone shows the list of the agents in place of the menu, with Back at its top. The path to a model is All models, then the agent, then the model.',
  rationale:
    'OpenCode decision 9 D, which the user proposed and chose on 15 December 2026: All models lists the agents, and each agent opens a submenu with its models. So a member sees which agent, and with it which login, a pick uses, also when OpenCode offers a model with the name of a Claude or Codex model. The names of the agents show in All models, and never as "Claude Code". A list of hundreds of endpoint models stays out of the way of the other agents. The favourites stay in the top menu, each with the mark of its agent, because two agents can offer models with the same name. This replaces the one submenu of every model in two groups with no brand names, which the user asked for on 16 November 2026. A phone has no room for a submenu beside the menu, so each level takes the place of the menu, and Back shows the level before it, as the user chose on 16 November 2026. Moved here from a saved state of the Model favourites page, with the same path, so that page shows only its canonical screen.',
  relatedDocs: [],
  propSchema: workspaceStateSchema,
  props: { ...readyWorkspace, composer: 'picker', allModels: 'agents' },
  render: (props, context) => (
    <WorkspaceScreen state={props} viewport={context.viewport} />
  ),
  variants: [
    {
      slug: 'claude',
      title: 'Models of Claude',
      description:
        'All models with Claude open. On a computer the models of Claude stand beside the Claude row: Opus 5.5, Sonnet 5.5, and Fable 5.1. The submenu marks Opus 5.5, the model of the current choice. A phone shows the models in place of the menu, with Back at its top and the name Claude under it. A pick changes the model. It keeps the effort when the model offers it, and otherwise takes the nearest lower effort.',
      rationale:
        'The user asked on 16 November 2026 that any model stays one level down. With one submenu for each agent, a model is two levels down, and the agent row names the agent of each model of its submenu (OpenCode decision 9 D). The submenu holds the model rows of the picker, so the rule of another agent and its icon stay as decision 51 sets them.',
      props: { allModels: 'claude' },
    },
    {
      slug: 'opencode',
      title: 'Models of OpenCode',
      description: `All models with OpenCode open. The model list of the OpenCode login names ${openCodeModels.length} models, so the submenu starts with a search field. Each model shows its model ID, such as moonshotai/kimi-k3 and z-ai/glm-5, because the list gives no names. The rows scroll under the search. This session runs Claude, so each OpenCode model ends with the external link icon: a pick opens a new session with the draft.`,
      rationale:
        'OpenCode decision 4 F, which the user proposed and chose on 15 December 2026: on an own endpoint login, the picker offers each model of the endpoint list, or the models that the owner saved with the login. The operator lists no OpenCode model, so each one shows its model ID, and runs at its default effort. OpenCode decision 9 D gives a long list a search. The list can name a Claude or a GPT model, such as anthropic/claude-opus-5-5, and the OpenCode row says which agent runs it.',
      props: { allModels: 'opencode' },
    },
    {
      slug: 'search',
      title: 'Search of the models',
      description: `Cal typed ${modelSearches.match} in the search of the OpenCode models. The submenu keeps each model whose name holds the words: moonshotai/kimi-k3 and moonshotai/kimi-k3-thinking. The words stay in the field, and a press on a row picks the model, as without a search.`,
      rationale:
        'A list of hundreds of models is too long to scan, so the search finds a model by any part of its name. It searches only the submenu of the open agent, so a match never hides which agent runs the model.',
      props: { allModels: 'opencode', modelSearch: 'match' },
    },
    {
      slug: 'no-match',
      title: 'No model matches',
      description: `Cal typed ${modelSearches.none}, and no model of the list holds it. One line says "No model matches “${modelSearches.none}”." in place of the rows. The words stay in the field.`,
      rationale:
        'The line says what the search found, in the words of the other searches of the app, such as the search of the orgs of the operator. A model that the list does not name cannot be picked here. Its owner can type its model ID into the model list of the login, as app/account/model-list/typed shows.',
      props: { allModels: 'opencode', modelSearch: 'no-match' },
    },
  ],
})
