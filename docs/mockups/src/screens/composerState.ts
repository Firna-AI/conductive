import { agentKeys } from '../fixtures/agents'
import { favouriteListKeys } from '../fixtures/favourites'
import { composerStates } from './chatStates'

/**
 * The parts of the workspace state that draw the composer of the open
 * session: its state, the login that a message runs on, the model of the
 * next message, and the model menu of an open picker. `workspaceState.ts`
 * adds them to the state of the screen.
 */
export const composerStateProperties = {
  /** The composer, as `composerStates` says. */
  composer: { enum: composerStates },
  /**
   * The login of the open session: the login of its starter, or the org
   * login of Acme (decisions 1 B, 6 A, and 7 B of the org logins plan). A
   * new session takes the default login of the viewer, here the org login.
   * With `no-starter-login`, an admin removed the org login.
   */
  login: { enum: ['starter', 'org'] },
  /**
   * The model, the effort, and the speed of the next message: those of
   * the workspace, the same with fast mode on, Sonnet 5.5 High, a model
   * that offers no fast mode, the model of the workspace at Max, or the
   * OpenCode model of an OpenCode session.
   */
  modelChoice: { enum: ['workspace', 'fast', 'no-fast', 'max', 'opencode'] },
  /**
   * The favourites of the model menu: the saved favourites of the viewer,
   * the first four of them, as a member who keeps four, the starting
   * favourites of an account that never changed them, or none after the
   * member removed each one.
   */
  favourites: { enum: favouriteListKeys },
  /**
   * All models of an open model menu: closed, open with the list of the
   * agents, or open with the models of one agent beside it (OpenCode
   * decision 9 D).
   */
  allModels: { enum: ['closed', 'agents', ...agentKeys] },
  /**
   * The search of a long list of models in All models: empty, with words
   * that find models, or with words that find none.
   */
  modelSearch: { enum: ['empty', 'match', 'no-match'] },
  /**
   * The model list of Cal's Claude login on his proxy: none, so his pickers
   * on it offer each model that the proxy lists, or the models that he
   * saved with the login.
   */
  modelList: { enum: ['endpoint', 'saved'] },
} as const

export const composerStateKeys = [
  'composer',
  'login',
  'modelChoice',
  'favourites',
  'allModels',
  'modelSearch',
  'modelList',
] as const

/**
 * An empty composer, on the login of the starter, with the workspace model,
 * and the saved favourites with All models closed and its search empty. An
 * own endpoint login has no saved model list.
 */
export const composerStateDefaults = {
  composer: 'empty',
  login: 'starter',
  modelChoice: 'workspace',
  favourites: 'saved',
  allModels: 'closed',
  modelSearch: 'empty',
  modelList: 'endpoint',
} as const
