import type { AppDependencies, AppEnv } from '../env'
import { workspaceBinding } from '../app-api/workspace-state'
import { configuredDefaultChoice, configuredModels } from '../app-api/models'
import { codexTaskOwner, type CodexTaskOwner } from '../codex-auth/tasks'
import { createAgentToolsHandler } from './handler'
import { generateImage } from './image-service'
import { requireFeatureResult } from '../features/result'
import {
  createWorkspaceFromTool,
  replayWorkspaceFromTool,
} from './workspace-create-composition'
import { writeWorkspaceFromTool } from './workspace-write-composition'
import { writeSectionFromTool } from './section-composition'
import { writeSessionFromTool } from './session-write-composition'

export function productionAgentTools(
  request: Request,
  env: AppEnv,
  dependencies: AppDependencies,
  codexTasks: CodexTaskOwner = codexTaskOwner(undefined),
): Promise<Response> {
  return createAgentToolsHandler(
    {
      DB: env.DB,
      MACHINE_ORIGIN: env.MACHINE_ORIGIN ?? '',
      APP_ORIGIN: env.APP_ORIGIN,
    },
    {
      generateImage: (call) =>
        generateImage(env, dependencies, codexTasks, call),
      writeSection: (input) => writeSectionFromTool(env, dependencies, input),
      previewCall: async (input) =>
        requireFeatureResult(
          await workspaceBinding(env)
            .getByName(input.workspaceId)
            .agentPreviewCall(input, env.APP_ORIGIN),
        ),
      writeWorkspace: (input) =>
        writeWorkspaceFromTool(env, dependencies, input),
      models: async () => configuredModels(env),
      writeSession: (input) => writeSessionFromTool(env, dependencies, input),
      listSessions: async (orgId, workspaceId, input) =>
        requireFeatureResult(
          await workspaceBinding(env)
            .getByName(workspaceId)
            .listAgentSessions(orgId, workspaceId, env.APP_ORIGIN, input),
        ),
      getSession: async (orgId, workspaceId, sessionId) =>
        requireFeatureResult(
          await workspaceBinding(env)
            .getByName(workspaceId)
            .getAgentSession(orgId, workspaceId, sessionId, env.APP_ORIGIN),
        ),
      getMessage: async (orgId, workspaceId, sessionId, messageId, input) =>
        requireFeatureResult(
          await workspaceBinding(env)
            .getByName(workspaceId)
            .getAgentMessage(
              orgId,
              workspaceId,
              sessionId,
              messageId,
              env.APP_ORIGIN,
              input,
            ),
        ),
      manageSession: async (input) =>
        requireFeatureResult(
          await workspaceBinding(env)
            .getByName(input.workspaceId)
            .manageAgentSession(input, env.APP_ORIGIN),
        ),
      readSession: async (orgId, workspaceId, sessionId, input) =>
        requireFeatureResult(
          await workspaceBinding(env)
            .getByName(workspaceId)
            .readAgentSession(
              orgId,
              workspaceId,
              sessionId,
              input,
              env.APP_ORIGIN,
            ),
        ),
      callingTurn: (id, turnId) =>
        workspaceBinding(env).getByName(id).callingToolTurn(id, turnId),
      callingWatchTurn: (id, turnId) =>
        workspaceBinding(env).getByName(id).callingWatchTurn(id, turnId),
      watchSession: async (input) =>
        requireFeatureResult(
          await workspaceBinding(env)
            .getByName(input.workspaceId)
            .watchAgentSession(input),
        ),
      recordSessionWatchWaiting: (input) =>
        workspaceBinding(env)
          .getByName(input.caller.workspaceId)
          .recordSessionWatchWaiting(input),
      ownerDefaultChoice: async () => configuredDefaultChoice(env),
      createWorkspace: (input) =>
        createWorkspaceFromTool(env, dependencies, input),
      replayWorkspaceCreation: (input) =>
        replayWorkspaceFromTool(env, dependencies, input),
    },
    dependencies.now,
  )(request)
}
