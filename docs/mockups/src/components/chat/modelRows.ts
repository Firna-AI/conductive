import type { MenuEntryData } from '../../entries/components/common/menuEntries'
import {
  agentKeys,
  agentNames,
  agents,
  isLoginAgent,
  type AgentKey,
} from '../../fixtures/agents'
import {
  loginModels as everyLoginModels,
  type LoginModels,
} from '../../fixtures/modelLists'

/**
 * The level of All models that is open: the list of the agents, or the
 * submenu of the models of one agent beside it (OpenCode decision 9 D).
 */
export type AllModelsLevel = 'agents' | AgentKey

/** What the model rows of a picker leave out, and what they add. */
export type ModelOffer = {
  /** The labels of the models of the operator that the menu leaves out. */
  hiddenModels?: readonly string[]
  /**
   * The models that only the model list of a login names, by default the
   * OpenCode list of `loginModels`.
   */
  loginModels?: LoginModels
}

/**
 * The external link icon of a model that opens a new session, which a
 * screen reader says as "New session".
 */
export function newSession(opens: boolean) {
  return opens
    ? ({ trailingIcon: 'external-link', trailingLabel: 'New session' } as const)
    : {}
}

/**
 * The models of one agent that a picker offers: each model of the
 * operator that the menu does not leave out, by its label, then each model
 * that only the model list of the login names, by its model ID.
 */
function offeredModels(agent: AgentKey, offer: ModelOffer): readonly string[] {
  const hidden = offer.hiddenModels ?? []
  const listed = isLoginAgent(agent)
    ? agents[agent].models
        .map((model) => model.name)
        .filter((name) => !hidden.includes(name))
    : []
  return [...listed, ...((offer.loginModels ?? everyLoginModels)[agent] ?? [])]
}

/** The submenu of an agent gets a search from this many models. */
const searchFrom = 10

/** The submenu of the agent has a search, because its list is long. */
export function hasSearch(agent: AgentKey, offer: ModelOffer): boolean {
  return offeredModels(agent, offer).length >= searchFrom
}

/**
 * The agents of All models, by name, each with its mark and the arrow of
 * its submenu. `open` is the agent whose submenu is open.
 */
export function agentRows(open?: AgentKey): MenuEntryData[] {
  return agentKeys.map((key): MenuEntryData => ({
    kind: 'item',
    label: agentNames[key],
    mark: { kind: 'agent', agent: key },
    submenu: key === open ? 'open' : 'closed',
  }))
}

/**
 * The rows of the submenu of one agent, each as `row` gives it. `query`
 * holds the words of the search, which keep only each model whose name
 * holds them.
 */
export function modelRows(
  agent: AgentKey,
  row: (model: string) => MenuEntryData,
  offer: ModelOffer,
  query = '',
): MenuEntryData[] {
  const words = query.trim().toLowerCase()
  return offeredModels(agent, offer)
    .filter((model) => model.toLowerCase().includes(words))
    .map(row)
}
