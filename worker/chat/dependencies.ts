import { modelChoice } from '../app-api/models'
import type { AppEnv } from '../env'
import { commitAuthor } from '../../src/shared/commit-author'
import { readUser } from '../data/users'
import { runnerTokenAllowed } from '../data/workspace-token-access'
import { randomToken } from '../security/crypto'
import { readConnectionAccess } from '../security/connection-access'
import { SecretRequestRecords } from '../secrets/request-records'
import { readSessionCapabilities } from '../secrets/session-capabilities'
import { resolveDefaultLogin } from './default-login'
import { resolveImageLogin } from './image-login'
import { loginResolver } from './login-access'
import {
  readLoginMetadata,
  type SessionLoginMetadata,
} from './login-availability'
import { readAutomaticTitleWorkspace } from './queries'
import { titleModelBinding } from './title-model'
import { readRunnerProtocolVersion } from './runner-version-data'
import type { ChatData, ChatDependencies } from './types'
import { resolveMessageAttachments } from './attachment-claims'
import { prepareMessageAttachments } from './attachment-copy'
import { finishAttachmentCopies } from './attachment-transfer-cleanup'
import { AttachmentPictureCopies } from './attachment-pictures'
import { attachmentWorkspace } from './attachment-claim-data'
import { resolveAttachmentPaths } from './attachment-paths'
import { filterRunnerOutput } from './runner-output'
import { refreshEndpointModels } from '../model-gateway/endpoint-model-refresh'
import { readRunnerBranches, readRunnerRepository } from './branch-data'

/**
 * The default seams of `WorkspaceChat`. A feature owner replaces one with an
 * override. The login resolver always wraps the override, so that the
 * sender's access check runs first.
 */
export function chatDependencies(
  env: AppEnv,
  workspaceId: () => string | null,
  storage: ChatData,
  overrides: Partial<ChatDependencies> = {},
): ChatDependencies {
  const pictures = new AttachmentPictureCopies(env, overrides.now ?? Date.now)
  return {
    normalizeChoice: (choice) => modelChoice(env, choice),
    refreshEndpointModels: async (owner, agent) => {
      await refreshEndpointModels(
        env,
        owner,
        agent,
        {
          fetch: (request) => fetch(request),
          now: overrides.now ?? Date.now,
        },
        { background: true },
      )
    },
    readBranches: (id) => readRunnerBranches(env.DB, id),
    readCapabilities: (id, sessionId) =>
      readSessionCapabilities(
        env.DB,
        new SecretRequestRecords(storage),
        id,
        sessionId,
      ),
    hasImageLogin: async (id, senderId) =>
      (await resolveImageLogin(env, id, senderId)) !== null,
    readRepository: (id) => readRunnerRepository(env.DB, id),
    readCommitAuthor: async (userId) => {
      const user = await readUser(env.DB, userId)
      return user ? commitAuthor(user) : null
    },
    readAutomaticTitleWorkspace: (id) =>
      readAutomaticTitleWorkspace(env.DB, id),
    runTitleModel: titleModelBinding(env),
    filterRunnerOutput: (transaction, workspace, input) =>
      filterRunnerOutput(env, transaction, workspace, input),
    now: Date.now,
    readRunnerAccess: (id, tokenHash) =>
      runnerTokenAllowed(env.DB, id, tokenHash),
    readRunnerProtocolVersion: (id) => readRunnerProtocolVersion(env.DB, id),
    readConnectionAccess: (tabs, now) =>
      readConnectionAccess(env.DB, tabs, now),
    randomId: randomToken,
    randomConnectionId: randomToken,
    refusedEndpointDomains: () =>
      env.PREVIEW_DOMAIN ? [env.PREVIEW_DOMAIN] : [],
    readLoginMetadata: (targets) => {
      const id = workspaceId()
      return id === null
        ? Promise.resolve(new Map<string, SessionLoginMetadata>())
        : readLoginMetadata(env, id, targets)
    },
    readOrgName: (orgId) =>
      env.DB.prepare('SELECT name FROM orgs WHERE id = ?')
        .bind(orgId)
        .first<string>('name'),
    resolveDefaultLogin: (userId, agent, excluded) => {
      const id = workspaceId()
      return id === null
        ? Promise.resolve(null)
        : resolveDefaultLogin(env, { workspaceId: id }, userId, agent, excluded)
    },
    resolveAttachments: (userId, id, ids, messageId, usedIds) =>
      resolveMessageAttachments(
        env,
        userId,
        id,
        ids,
        messageId,
        usedIds,
        (overrides.now ?? Date.now)(),
      ),
    prepareAttachments: (id, userId, messageId, attachments, sandboxId) =>
      prepareMessageAttachments(
        env,
        id,
        userId,
        messageId,
        attachments,
        sandboxId,
      ),
    completeAttachments: (id, attachments, sandboxId) =>
      finishAttachmentCopies(env, id, attachments, sandboxId),
    copyAttachedPictures: (id, attachments) => pictures.copy(id, attachments),
    attachmentSandboxId: async (id, userId) =>
      (await attachmentWorkspace(env.DB, id, userId))?.sandboxId ?? null,
    resolveAttachmentPaths: (id, userId, attachments) =>
      resolveAttachmentPaths(env, id, userId, attachments),
    receiveFileResult: async () => undefined,
    runnerAttached: () => undefined,
    runnerDetached: () => undefined,
    runnerEventStored: async () => undefined,
    runnerReady: async () => undefined,
    runnerHello: async () => undefined,
    runnerDisconnected: async () => undefined,
    runnerUnsupported: async () => undefined,
    turnDispatching: async () => true,
    turnDispatchFailed: async () => undefined,
    turnEnded: async () => undefined,
    browserOpened: async () => undefined,
    browserClosed: async () => undefined,
    waitUntil: (promise) => {
      void promise.catch(() => undefined)
    },
    matchesObject: () => true,
    ...overrides,
    resolveLogin: loginResolver(env, workspaceId, overrides.resolveLogin),
  }
}
