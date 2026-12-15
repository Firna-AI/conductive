import { chatGptSignInCopy } from '../../../../src/ui/components/settings/chatGptSignInCopy'
import type { LoginAgentKey } from './agents'
import { keptModelCheck, proxyModelCheck } from './endpointModels'
import { savedClaudeList } from './modelLists'
import { type ModelListCheck } from '../../../../src/ui/components/settings/modelListCheck'

/**
 * How a user connects an agent: Claude with a subscription token from
 * `claude setup-token` or an Anthropic API key, and Codex with an OpenAI
 * API key or a device code sign-in to the ChatGPT plan of the user
 * (decisions 24, 37, and 175). The Claude token and the ChatGPT sign-in
 * are both of the kind `token`.
 */
export const loginKinds = ['token', 'api-key', 'endpoint'] as const

export type LoginKind = (typeof loginKinds)[number]

/**
 * A connected own endpoint login, as the account shows it: the host of its
 * endpoint. The key and the full address never go back to the browser.
 */
export type EndpointLogin = {
  kind: 'endpoint'
  host: string
  /** The last model list that the app read, when it lacks models of the app. */
  models?: ModelListCheck
  /** The read of the model list at a save or a Refresh failed. The app keeps the last list. */
  readFailed?: boolean
  /**
   * The save added `/v1` to the typed address, because only that address
   * lists the models. The page keeps the note until it reloads.
   */
  addedV1?: boolean
  /**
   * The model IDs that the owner saved with the login. The pickers on the
   * login offer exactly these. Without them, they offer each model that the
   * endpoint lists (OpenCode decision 4 F).
   */
  modelList?: readonly string[]
}

/** A connected login, as the account shows it: its kind, or an own endpoint. */
export type AgentLogin = { kind: 'token' | 'api-key' } | EndpointLogin

/** The agents that a user connected, and how. */
export type AgentLogins = Readonly<Partial<Record<LoginAgentKey, AgentLogin>>>

/** The logins of the account: Claude with a token, Codex with an API key. */
export const accountLogins: Readonly<Record<LoginAgentKey, AgentLogin>> = {
  claude: { kind: 'token' },
  codex: { kind: 'api-key' },
}

/** The host of Cal's proxy, which serves both agents. */
export const endpointHost = 'proxy.example.com'

/** The logins of the account after Cal connected both agents to the proxy. */
export const endpointLogins: AgentLogins = {
  claude: { kind: 'endpoint', host: endpointHost },
  codex: { kind: 'endpoint', host: endpointHost },
}

/**
 * The same logins when the model list of the proxy lacks a Claude model of
 * the app. The list names every Codex model of the app.
 */
export const unlistedModelLogins: AgentLogins = {
  claude: { kind: 'endpoint', host: endpointHost, models: proxyModelCheck },
  codex: { kind: 'endpoint', host: endpointHost },
}

/**
 * The logins after Cal connected Codex with the address of the Claude
 * login, `https://proxy.example.com`. The proxy lists its models only
 * under `/v1`, so the save stored that address with `/v1` added.
 */
export const addedV1Logins: AgentLogins = {
  claude: { kind: 'endpoint', host: endpointHost },
  codex: { kind: 'endpoint', host: endpointHost, addedV1: true },
}

/** The logins after the proxy refused the key at a Refresh of each list. */
export const readFailedLogins: AgentLogins = {
  claude: { kind: 'endpoint', host: endpointHost, readFailed: true },
  codex: { kind: 'endpoint', host: endpointHost, readFailed: true },
}

/**
 * The same failed reads, when the last Claude list that the app read lacks
 * a Claude model of the app. A failed read keeps that list.
 */
export const keptListLogins: AgentLogins = {
  claude: {
    kind: 'endpoint',
    host: endpointHost,
    models: keptModelCheck,
    readFailed: true,
  },
  codex: { kind: 'endpoint', host: endpointHost, readFailed: true },
}

/**
 * The logins after Cal connected Claude to the proxy with a model list:
 * two models of the list of the proxy, and a model ID that he typed.
 */
export const savedListLogins: AgentLogins = {
  claude: { kind: 'endpoint', host: endpointHost, modelList: savedClaudeList },
  codex: { kind: 'endpoint', host: endpointHost },
}

/**
 * Whether a new login lets other members use it in the sessions of its
 * owner, by agent and kind (decisions 116, 171, and 175). A Claude
 * subscription is for one person, and the terms of OpenAI forbid making a
 * ChatGPT account available to anyone else, so both tokens start off. An
 * API key starts on, because its owner may let a team use it.
 */
export const sharedByDefault: Readonly<
  Record<LoginAgentKey, Readonly<Record<LoginKind, boolean>>>
> = {
  claude: { token: false, 'api-key': true, endpoint: true },
  codex: { token: false, 'api-key': true, endpoint: true },
}

/**
 * The cause of a save that the app did not make: the message of a failed
 * save of the server. A change of the share setting, a change of the switch
 * "Use for every member" of an org login, and an org login whose Connect
 * failed show it.
 */
export const shareNotSavedCause = 'The request failed. Try again.'

/**
 * How the gateway calls an own endpoint for each agent. The base address of
 * Claude has no `/v1`, and the base address of Codex ends with `/v1`, as
 * `basePath` says. The gateway adds `requestPath` of the agent program to
 * the base address.
 */
export const endpointApis: Readonly<
  Record<LoginAgentKey, { basePath: string; requestPath: string }>
> = {
  claude: { basePath: '', requestPath: '/v1/messages' },
  codex: { basePath: '/v1', requestPath: '/responses' },
}

/**
 * The address of the endpoint at `host` as its owner types it for each
 * agent, with a final `/v1/`, and the base address that the form saves from
 * it. One shared rule checks the address and builds each request address
 * from it. It keeps a query, and it drops a fragment, a trailing slash, and
 * a final `/v1` of a Claude address.
 */
export function typedEndpoint(
  agent: LoginAgentKey,
  host: string,
): { typed: string; saved: string } {
  const origin = `https://${host}`
  return {
    typed: `${origin}/v1/`,
    saved: `${origin}${endpointApis[agent].basePath}`,
  }
}

/**
 * The origin of an address that the rule refuses: a proxy on Cal's own
 * computer, on `http://`. The gateway calls each endpoint over the internet,
 * so the rule accepts only an `https://` address with a public host name and
 * no user name or password. It refuses `localhost`, names of one label,
 * internal names, and the names of the app and of its previews. It also
 * refuses each IP address, IPv4 or IPv6, as the host, because a fetch from
 * the Worker to an IP address can fail. A host name that points to the IP
 * address, such as `136.115.241.64.sslip.io`, works when the server has a
 * certificate for that name. The refusal names the rule in plain words.
 */
export const refusedEndpoint = {
  origin: 'http://localhost:8317',
  cause:
    'Use a public https:// address with a host name, without a user name or a password.',
} as const

/** A key in its field, which shows only as dots. */
export const pastedKey = 'pasted-key-of-the-endpoint'
/** The page of OpenAI where a user enters the code of a ChatGPT sign-in. */
export const chatGptDevicePage = 'https://auth.openai.com/codex/device'

/** The one-time code that OpenAI gave for a ChatGPT sign-in. */
export const chatGptCode = 'HZQW-7KMT'

/**
 * The cause of a ChatGPT sign-in that OpenAI refused, because device code
 * sign-in is off for the ChatGPT account of the user.
 */
export const signInRefusedCause: string = chatGptSignInCopy.causes.refused

/**
 * The cause of a Codex login that the app can no longer use, as the field
 * `unusableCause` of the login status carries it: OpenAI did not renew the
 * ChatGPT sign-in.
 */
export const codexUnusableCause: string = chatGptSignInCopy.causes.notRenewed
