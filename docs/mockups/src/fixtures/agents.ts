import type { effortLabels } from '../../../../src/shared/agents'

/**
 * The agents that a message can use: Claude, Codex, and OpenCode. The
 * operator of the app lists the models of Claude and Codex, with their
 * effort levels. The operator lists no OpenCode model: the pickers offer
 * the models of the endpoint of the OpenCode login, as OpenCode decision
 * 4 F says.
 */

export const agentKeys = ['claude', 'codex', 'opencode'] as const

export type AgentKey = (typeof agentKeys)[number]

/**
 * Claude and Codex: the agents of the model list of the operator, and the
 * agents whose logins Account settings and the Agents tab of the org
 * settings draw. The mockups draw no OpenCode login yet, because OpenCode
 * decisions 2 and 3 choose its kinds of login. The tests of the app reuse
 * the choices and the models of these agents, so their types stay those of
 * the wire.
 */
export const loginAgentKeys = [
  'claude',
  'codex',
] as const satisfies readonly AgentKey[]

export type LoginAgentKey = (typeof loginAgentKeys)[number]

/** The agent has a login, and models in the list of the operator. */
export function isLoginAgent(agent: AgentKey): agent is LoginAgentKey {
  return loginAgentKeys.some((key) => key === agent)
}

/** The name of each agent, as menus and labels show it. */
export const agentNames: Readonly<Record<AgentKey, string>> = {
  claude: 'Claude',
  codex: 'Codex',
  opencode: 'OpenCode',
}

/** An effort level of a model in the list of the operator. */
export type ListedEffort = keyof typeof effortLabels

/**
 * An effort level that a picker can show: a level of the list of the
 * operator, or `default`, the one effort of a model that the operator does
 * not list. Such a model runs at its own default effort (OpenCode decision
 * 4 F).
 */
export type EffortKey = ListedEffort | 'default'

type Model = {
  /** The model ID, as the model list of an endpoint names it. */
  id: string
  name: string
  /** The effort levels that the model accepts, from the lowest. */
  efforts: readonly ListedEffort[]
  /** The model offers fast mode, so the menu shows the Fast switch. */
  fast?: boolean
}

export type Agent = {
  key: LoginAgentKey
  name: string
  models: readonly Model[]
}

/** The model list of the operator, for each agent that it lists. */
export const agents: Readonly<Record<LoginAgentKey, Agent>> = {
  claude: {
    key: 'claude',
    name: agentNames.claude,
    models: [
      {
        id: 'claude-opus-5-5',
        name: 'Opus 5.5',
        efforts: ['low', 'medium', 'high', 'xhigh', 'max', 'ultra'],
        fast: true,
      },
      {
        id: 'claude-sonnet-5-5',
        name: 'Sonnet 5.5',
        efforts: ['low', 'medium', 'high', 'max'],
      },
      {
        id: 'claude-fable-5-1',
        name: 'Fable 5.1',
        efforts: ['low', 'medium', 'high'],
      },
    ],
  },
  codex: {
    key: 'codex',
    name: agentNames.codex,
    models: [
      {
        id: 'gpt-6.1-sol',
        name: 'GPT-6.1 Sol',
        efforts: ['none', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'],
        fast: true,
      },
      {
        id: 'gpt-6-astra',
        name: 'GPT-6 Astra',
        efforts: ['low', 'medium', 'high'],
        fast: true,
      },
    ],
  },
}

/**
 * The agent, the model, the effort, and the speed of a message, on a model
 * of the list of the operator.
 */
export type AgentChoice = {
  agent: LoginAgentKey
  model: string
  effort: ListedEffort
  /**
   * Fast mode: faster output at a higher price. A choice without the field
   * has fast mode off, so the tests of the app can reuse these choices.
   */
  fast?: boolean
}

/**
 * A choice that a model picker can hold: a choice of the list of the
 * operator, an OpenCode model, or a model that only the model list of a
 * login names. The last two show their model ID, and run at their default
 * effort (OpenCode decision 4 F).
 */
export type PickerChoice = {
  agent: AgentKey
  model: string
  effort: EffortKey
  fast?: boolean
}

/** What a new workspace starts with, from the account settings. */
export const defaultChoice: AgentChoice = {
  agent: 'claude',
  model: 'Opus 5.5',
  effort: 'high',
}

/** The default choice with fast mode on. */
export const fastChoice: AgentChoice = { ...defaultChoice, fast: true }

/** A model without fast mode, so its menu has no Fast switch. */
export const noFastChoice: AgentChoice = {
  agent: 'claude',
  model: 'Sonnet 5.5',
  effort: 'high',
}

/**
 * The merge queue model that Cal saved in Preferences, one of his
 * favourites. Each restack session of a pull request that Cal queued starts
 * with it.
 */
export const mergeQueueChoice: AgentChoice = {
  agent: 'claude',
  model: 'Sonnet 5.5',
  effort: 'medium',
}

/** The model of the list of the operator that a choice names, if any. */
function listedModel(choice: PickerChoice): Model | undefined {
  if (!isLoginAgent(choice.agent)) return undefined
  return agents[choice.agent].models.find((item) => item.name === choice.model)
}

/**
 * The effort levels of the chosen model. A model that the operator does
 * not list offers one effort, its own default.
 */
export function effortsFor(choice: PickerChoice): readonly EffortKey[] {
  return listedModel(choice)?.efforts ?? ['default']
}

/**
 * The chosen model offers fast mode. A model that the operator does not
 * list offers none, so its menu has no Fast switch.
 */
export function offersFast(choice: PickerChoice): boolean {
  return listedModel(choice)?.fast === true
}
