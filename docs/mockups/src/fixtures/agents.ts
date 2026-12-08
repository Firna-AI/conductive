import type { effortLabels } from '../../../../src/shared/agents'

/**
 * The agents that a message can use, with their models and effort levels.
 * Claude and Codex run on a login of the account or of the org. The test
 * fixtures of the app read `agents`, `AgentChoice`, and the choices that
 * use them, so these hold only Claude and Codex.
 */

export const agentKeys = ['claude', 'codex'] as const

export type AgentKey = (typeof agentKeys)[number]

/**
 * Every agent of the model picker: Claude, Codex, and Antigravity, the
 * program of Google that runs the Gemini models on the Google AI plan of
 * the member. Antigravity has no login of the account or of the org. Each
 * member signs in to Google once, and the Worker gives that sign-in to each
 * Antigravity turn of the member in every workspace.
 */
export const modelAgentKeys = [...agentKeys, 'antigravity'] as const

export type ModelAgentKey = (typeof modelAgentKeys)[number]

export type EffortKey = keyof typeof effortLabels

type Model = {
  name: string
  /** The effort levels that the model accepts, from the lowest. */
  efforts: readonly EffortKey[]
  /** The model offers fast mode, so the menu shows the Fast switch. */
  fast?: boolean
}

export type Agent<Key extends ModelAgentKey = AgentKey> = {
  key: Key
  name: string
  models: readonly Model[]
}

export const agents: Readonly<Record<AgentKey, Agent>> = {
  claude: {
    key: 'claude',
    name: 'Claude',
    models: [
      {
        name: 'Opus 5.5',
        efforts: ['low', 'medium', 'high', 'xhigh', 'max', 'ultra'],
        fast: true,
      },
      { name: 'Sonnet 5.5', efforts: ['low', 'medium', 'high', 'max'] },
      { name: 'Fable 5.1', efforts: ['low', 'medium', 'high'] },
    ],
  },
  codex: {
    key: 'codex',
    name: 'Codex',
    models: [
      {
        name: 'GPT-6.1 Sol',
        efforts: ['none', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'],
        fast: true,
      },
      { name: 'GPT-6 Astra', efforts: ['low', 'medium', 'high'], fast: true },
    ],
  },
}

/**
 * Antigravity and its Gemini models. Each effort stands for the thinking
 * level of Antigravity with the same strength, so each model offers only
 * the levels that Antigravity offers. No Gemini model offers fast mode.
 */
const antigravity: Agent<'antigravity'> = {
  key: 'antigravity',
  name: 'Antigravity',
  models: [
    { name: 'Gemini 4 Neon', efforts: ['low', 'medium', 'high'] },
    { name: 'Gemini 4 Hydrogen', efforts: ['low', 'medium', 'high'] },
    { name: 'Gemini 3.8 Flash', efforts: ['none', 'low', 'medium', 'high'] },
  ],
}

/** Every agent of the model picker, in the order of its groups. */
export const modelAgents: Readonly<
  Record<ModelAgentKey, Agent<ModelAgentKey>>
> = { ...agents, antigravity }

/** The agent, the model, the effort, and the speed of a message. */
export type AgentChoice = {
  agent: AgentKey
  model: string
  effort: EffortKey
  /**
   * Fast mode: faster output at a higher price. A choice without the field
   * has fast mode off, so the tests of the app can reuse these choices.
   */
  fast?: boolean
}

/**
 * A choice of the model picker, which can also name a Gemini model of
 * Antigravity.
 */
export type ModelChoice = Omit<AgentChoice, 'agent'> & { agent: ModelAgentKey }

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
 * The Gemini model that Cal picks for Antigravity. It runs on his Google AI
 * plan after he signs in to Google once.
 */
export const geminiChoice: ModelChoice = {
  agent: 'antigravity',
  model: 'Gemini 4 Neon',
  effort: 'high',
}

/** The labels of the Gemini models, which run only on a Google sign-in. */
export const geminiModels: readonly string[] = antigravity.models.map(
  (model) => model.name,
)

/** The effort levels of the chosen model. */
export function effortsFor(choice: ModelChoice): readonly EffortKey[] {
  const model = modelAgents[choice.agent].models.find(
    (item) => item.name === choice.model,
  )
  return model?.efforts ?? []
}

/** The chosen model offers fast mode. */
export function offersFast(choice: ModelChoice): boolean {
  const model = modelAgents[choice.agent].models.find(
    (item) => item.name === choice.model,
  )
  return model?.fast === true
}
