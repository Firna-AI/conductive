import {
  agents,
  mergeQueueChoice,
  noFastChoice,
  type PickerChoice,
} from '../fixtures/agents'
import { unlistedChoice, unlistedLabels } from '../fixtures/endpointModels'
import {
  loginModels,
  modelSearches,
  openCodeChoice,
  proxyLoginModels,
  savedClaudeList,
  typedChoice,
} from '../fixtures/modelLists'
import type { Workspace } from '../fixtures/workspaces'
import type { WorkspaceState } from './workspaceState'

/**
 * The model, the effort, and the speed of the next message of a state: those
 * of the workspace, the same with fast mode on, a model that offers no fast
 * mode, the model of the workspace at Max, or an OpenCode model. The
 * restack session of the merge queue started with the merge queue model of
 * Cal, who queued the pull request, so it takes that model in place of the
 * model of the workspace. After a turn on a model that the endpoint does
 * not serve, the session keeps that model.
 */
export function choiceOf(
  state: WorkspaceState,
  workspace: Workspace,
): PickerChoice {
  if (state.conversation === 'model-not-served') return unlistedChoice
  if (state.conversation === 'typed-not-served') return typedChoice
  switch (state.modelChoice) {
    case 'workspace':
      return state.tab === 'restack-session'
        ? mergeQueueChoice
        : workspace.choice
    case 'fast':
      return { ...workspace.choice, fast: true }
    case 'no-fast':
      return noFastChoice
    case 'max':
      return { ...workspace.choice, effort: 'max' }
    case 'opencode':
      return openCodeChoice
  }
}

/** The words in the search of All models in each state of `modelSearch`. */
const searchWords = {
  empty: undefined,
  match: modelSearches.match,
  'no-match': modelSearches.none,
} as const

/** The Claude models of the operator, split by Cal's saved model list. */
const claudeModels = agents.claude.models
const operatorIds = claudeModels.map((model) => model.id)

/**
 * What the pickers of Cal on his proxy offer with his saved model list:
 * the Claude models of the operator that the list leaves out, and the
 * models of the list that the operator does not list, with the OpenCode
 * list.
 */
const savedListOffer = {
  hiddenModels: claudeModels
    .filter((model) => !savedClaudeList.includes(model.id))
    .map((model) => model.name),
  loginModels: {
    ...loginModels,
    claude: savedClaudeList.filter((id) => !operatorIds.includes(id)),
  },
}

/**
 * The models that a picker leaves out and adds on its login. On an own
 * endpoint login, the picker offers the models of the model list of its
 * endpoint, or the models that its owner saved with the login (OpenCode
 * decision 4 F). `endpoint` says that the picker is on such a list: the
 * pickers of Cal on his proxy, or every picker on the org login of Acme. No
 * endpoint list names Fable 5.1, so the menu leaves it out, and the list of
 * the proxy names one Claude model that the operator does not list. A
 * session keeps its current model.
 */
function offerOf(
  state: WorkspaceState,
  choice: PickerChoice,
  login: { endpoint: boolean; org: boolean },
) {
  if (!login.endpoint)
    return { hiddenModels: undefined, loginModels: undefined }
  const own = !login.org
  const offer =
    own && state.modelList === 'saved'
      ? savedListOffer
      : {
          hiddenModels: unlistedLabels,
          loginModels: own ? proxyLoginModels : undefined,
        }
  return {
    ...offer,
    hiddenModels: offer.hiddenModels.filter((name) => name !== choice.model),
  }
}

/**
 * The open model menu of a state: the level of All models, the words of
 * its search, and the models that it leaves out and adds on its login.
 */
export function modelMenuOf(
  state: WorkspaceState,
  choice: PickerChoice,
  login: { endpoint: boolean; org: boolean },
) {
  return {
    allModels: state.allModels === 'closed' ? undefined : state.allModels,
    search: searchWords[state.modelSearch],
    ...offerOf(state, choice, login),
  }
}
