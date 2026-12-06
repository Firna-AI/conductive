import type { GenerateImageResponse } from '../../src/shared/generated/GenerateImageResponse'
import { resolveImageLogin } from '../chat/image-login'
import type { CodexTaskOwner } from '../codex-auth/tasks'
import type { AppEnv, AppDependencies } from '../env'
import { gatewayLogin, decryptGatewayLogin } from '../model-gateway/login'
import { generateChatGptImage } from './image-chatgpt'
import { imageError } from './image-errors'
import { dispatchImage, imageRequest } from './image-upstream'
import { readGeneratedImage } from './image-upstream-response'
import type { ImageToolCall } from './services'

const openAiImages = 'https://api.openai.com/v1/images'

export async function generateImage(
  env: AppEnv,
  dependencies: AppDependencies,
  tasks: CodexTaskOwner,
  call: ImageToolCall,
): Promise<GenerateImageResponse> {
  const { workspaceId, senderUserId } = call.turn
  const choice = await resolveImageLogin(env, workspaceId, senderUserId)
  if (!choice) throw imageError('image_login_required')
  if (choice.kind === 'token')
    return generateChatGptImage(env, dependencies, tasks, call)
  const row = await gatewayLogin(
    env,
    workspaceId,
    choice.login,
    'codex',
    senderUserId,
  )
  if (row?.loginKind.kind !== 'api-key')
    throw imageError('image_login_required')
  const login = await decryptGatewayLogin(env, row).catch(() => null)
  if (login?.kind !== 'api-key') throw imageError('image_login_refused')
  const headers = new Headers({ Authorization: `Bearer ${login.secret}` })
  const request = imageRequest(openAiImages, call.input, headers, call.signal)
  return readGeneratedImage(
    await dispatchImage(
      dependencies.fetch,
      request,
      call.confirmTurn,
      call.input.upload,
    ),
    call.signal,
    [login.secret, request.url, new URL(request.url).origin],
    call.input.model,
  )
}
