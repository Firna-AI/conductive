import type { AllModelsLevel } from '../../../components/chat/modelRows'
import { agentKeys } from '../../../fixtures/agents'

/** The levels of All models, as `AllModelsLevel` lists them. */
const allModelsLevels = [
  'agents',
  ...agentKeys,
] as const satisfies readonly AllModelsLevel[]

/**
 * The open level of All models: the list of the agents, or with it the
 * submenu of the models of one agent.
 */
export const allModelsSchema = { enum: allModelsLevels } as const

/** A list of model IDs. */
const modelIds = { type: 'array', items: { type: 'string' } } as const

/**
 * The models that only the model lists of the logins name, for each agent,
 * as `LoginModels`.
 */
export const loginModelsSchema = {
  type: 'object',
  additionalProperties: false,
  properties: { claude: modelIds, codex: modelIds, opencode: modelIds },
} as const
