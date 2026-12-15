import type { AgentKey, LoginAgentKey, PickerChoice } from './agents'

/**
 * The models of the model list of a login that the operator does not list,
 * for each agent, by model ID. On an own endpoint login, the picker offers
 * the models of the endpoint list, or the models that its owner saved with
 * the login (OpenCode decision 4 F). A model that the operator also lists
 * keeps its label and its efforts. Each other model shows its model ID, and
 * runs at its default effort.
 */
export type LoginModels = Readonly<Partial<Record<AgentKey, readonly string[]>>>

/**
 * The model list of the OpenCode login of each person in the mockups: one
 * endpoint that serves the models of many hosts. Its list gives no names,
 * so each model shows its model ID. The operator lists no OpenCode model,
 * so each one runs at its default effort.
 */
export const openCodeModels: readonly string[] = [
  'anthropic/claude-opus-5-5',
  'deepseek/deepseek-v4',
  'deepseek/deepseek-v4-flash',
  'google/gemini-4-pro',
  'minimax/minimax-m3',
  'mistralai/devstral-3',
  'moonshotai/kimi-k3',
  'moonshotai/kimi-k3-thinking',
  'openai/gpt-6.1-sol',
  'qwen/qwen3-coder',
  'qwen/qwen3-coder-flash',
  'z-ai/glm-5',
  'z-ai/glm-5-air',
]

/**
 * The models that each picker of the mockups adds after the models of the
 * operator: the OpenCode list.
 */
export const loginModels: LoginModels = { opencode: openCodeModels }

/** The Claude model that the list of Cal's proxy names, and the operator does not. */
export const proxyOnlyModel = 'claude-haiku-5-5'

/**
 * The models that the pickers on Cal's proxy add: the Claude model that
 * only the proxy lists, and the OpenCode list.
 */
export const proxyLoginModels: LoginModels = {
  ...loginModels,
  claude: [proxyOnlyModel],
}

/**
 * The model ID that Cal typed into the model list of his Claude login,
 * because the list of the proxy does not name it. The proxy does not serve
 * it either, so a turn on it fails.
 */
export const typedModel = 'claude-opus-5-5-preview'

/**
 * The model list that the endpoint of an own endpoint form gives for each
 * agent: the Claude list of Cal's proxy, and the Codex list of the gateway
 * of Acme. The form reads it once the address and the key are in their
 * fields. Each model ID of the list of the operator keeps its label.
 */
export const endpointLists: Readonly<Record<LoginAgentKey, readonly string[]>> =
  {
    claude: ['claude-opus-5-5', 'claude-sonnet-5-5', proxyOnlyModel],
    codex: ['gpt-6.1-sol', 'gpt-6-astra', 'gpt-6-astra-mini'],
  }

/** The models that the owner of each form chose in its model list field. */
export const chosenModels: Readonly<Record<LoginAgentKey, readonly string[]>> =
  {
    claude: ['claude-opus-5-5', proxyOnlyModel],
    codex: ['gpt-6.1-sol', 'gpt-6-astra-mini'],
  }

/** The model ID that the owner of each form types, which its list lacks. */
export const typedModels: Readonly<Record<LoginAgentKey, string>> = {
  claude: typedModel,
  codex: 'gpt-6.1-sol-preview',
}

/** The model list that Cal saved with his Claude login on the proxy. */
export const savedClaudeList: readonly string[] = [
  ...chosenModels.claude,
  typedModel,
]

/** The choice of a session on the typed model, at its default effort. */
export const typedChoice: PickerChoice = {
  agent: 'claude',
  model: typedModel,
  effort: 'default',
}

/** The OpenCode model of an OpenCode session, at its default effort. */
export const openCodeChoice: PickerChoice = {
  agent: 'opencode',
  model: 'moonshotai/kimi-k3',
  effort: 'default',
}

/** The words in the search of the OpenCode models, and a search with no match. */
export const modelSearches = { match: 'kimi', none: 'kimi-k4' } as const
