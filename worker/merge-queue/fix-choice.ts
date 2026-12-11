import type { AgentChoice } from '../../src/shared/generated/AgentChoice'

import { accountDefault } from '../app-api/account-data'
import { accountMergeQueueChoice } from '../app-api/merge-queue-model-data'
import { configuredDefaultChoice } from '../app-api/models'
import type { AppEnv } from '../env'

/**
 * The model of the new session of a restack turn: the merge queue model of
 * the queuer, then the saved default of the queuer with its fast mode, then
 * the app default with fast mode off. Without an app default, it throws
 * `default_model_unavailable`, and the queue retries the turn.
 */
export async function restackChoice(
  env: Pick<AppEnv, 'DB' | 'CONDUCTIVE_DEFAULT_CHOICE'>,
  queuerUserId: string,
): Promise<AgentChoice> {
  return (
    (await accountMergeQueueChoice(env.DB, queuerUserId)) ??
    (await accountDefault(env.DB, queuerUserId)) ??
    configuredDefaultChoice(env)
  )
}
