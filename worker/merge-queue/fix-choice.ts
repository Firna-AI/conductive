import { findModel } from '../../src/shared/agents'
import type { AgentChoice } from '../../src/shared/generated/AgentChoice'

import { accountDefault, accountFavouriteList } from '../app-api/account-data'
import { accountMergeQueueChoice } from '../app-api/merge-queue-model-data'
import { configuredDefaultChoice, configuredModels } from '../app-api/models'
import type { AppEnv } from '../env'

/**
 * The model of the new session of a restack turn, and whether the queuer
 * saved it.
 */
export interface RestackChoice {
  choice: AgentChoice
  /** False for the app default, which the queuer did not choose. */
  saved: boolean
}

/**
 * The model of the new session of a restack turn: the merge queue model of
 * the queuer, then the saved default of the queuer with its fast mode, then
 * the app default with fast mode off. Without an app default, it throws
 * `default_model_unavailable`, and the queue retries the turn.
 */
export async function restackChoice(
  env: Pick<AppEnv, 'DB' | 'CONDUCTIVE_DEFAULT_CHOICE'>,
  queuerUserId: string,
): Promise<RestackChoice> {
  const saved =
    (await accountMergeQueueChoice(env.DB, queuerUserId)) ??
    (await accountDefault(env.DB, queuerUserId))
  return saved
    ? { choice: saved, saved: true }
    : { choice: configuredDefaultChoice(env), saved: false }
}

/**
 * The favourites of the queuer, in their order: the saved favourites, else
 * the starting favourites. It leaves out each favourite whose model the
 * model list does not hold, as the model menu does. Without a model list,
 * it throws `models_unavailable`, and the queue retries the turn.
 */
export async function restackFavourites(
  env: Pick<
    AppEnv,
    | 'DB'
    | 'CONDUCTIVE_MODELS'
    | 'CONDUCTIVE_DEFAULT_CHOICE'
    | 'CONDUCTIVE_STARTING_FAVOURITES'
  >,
  queuerUserId: string,
): Promise<AgentChoice[]> {
  const favourites = await accountFavouriteList(env, queuerUserId)
  const models = configuredModels(env)
  return favourites.filter(
    (favourite) => findModel(models, favourite) !== undefined,
  )
}
