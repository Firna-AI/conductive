import type { GenerateImageResponse } from '../../src/shared/generated/GenerateImageResponse'
import { freshCodexLogin } from '../codex-auth/renew'
import type { CodexTaskOwner } from '../codex-auth/tasks'
import type { CodexTokens } from '../codex-auth/tokens'
import type { AppEnv, AppDependencies, HttpFetch } from '../env'
import { HttpError } from '../http'
import { readBoundedJson } from '../http/bounded-body'
import { codexRouting } from '../model-gateway/codex-routing'
import { chatGptEgress, chatGptHost } from '../model-gateway/egress'
import { setCodexAccountHeaders } from '../model-gateway/headers'
import { codexTokenPaths } from '../model-gateway/paths'
import { imageError } from './image-errors'
import { fetchImageUpstream, imageRequest } from './image-upstream'
import { readGeneratedImage } from './image-upstream-response'
import type { ImageToolCall } from './services'

const accountsUrl = `https://chatgpt.com${codexTokenPaths.accounts}`

async function accessTokens(
  env: AppEnv,
  dependencies: AppDependencies,
  tasks: CodexTaskOwner,
  senderId: string,
  failed?: string,
) {
  try {
    return await freshCodexLogin(env, senderId, dependencies, tasks, failed)
  } catch (error) {
    if (error instanceof HttpError && error.code === 'codex_reconnect_required')
      throw imageError('image_login_refused')
    throw imageError('image_upstream_unavailable')
  }
}

function backend(value: unknown, accountId: string) {
  try {
    const routing = codexRouting(value, accountId)
    const origin = new URL(routing.origin)
    if (origin.port || !chatGptHost(origin.hostname))
      throw imageError('image_upstream_unavailable')
    return routing
  } catch {
    throw imageError('image_upstream_unavailable')
  }
}

async function callImageBackend(
  fetch: HttpFetch,
  tokens: CodexTokens,
  call: ImageToolCall,
) {
  const headers = new Headers({ Accept: 'application/json' })
  setCodexAccountHeaders(headers, tokens)
  const accounts = await fetchImageUpstream(
    fetch,
    new Request(accountsUrl, {
      headers,
      redirect: 'manual',
      signal: call.signal,
    }),
  )
  if (!accounts.ok) return { response: accounts, url: accountsUrl }
  const value = await readBoundedJson(accounts.body, 1_000_000).catch(
    () => null,
  )
  const routing = backend(value, tokens.accountId)
  if (routing.override)
    headers.set('x-openai-account-routing-override', routing.override)
  await call.confirmTurn()
  // Live ChatGPT edits are unverified. Use the Images API multipart fields.
  const request = imageRequest(
    `${routing.origin}/backend-api/codex/images`,
    call.input,
    headers,
    call.signal,
  )
  return {
    response: await fetchImageUpstream(fetch, request),
    url: request.url,
  }
}

export async function generateChatGptImage(
  env: AppEnv,
  dependencies: AppDependencies,
  tasks: CodexTaskOwner,
  call: ImageToolCall,
): Promise<GenerateImageResponse> {
  const { fetch } = chatGptEgress(env, dependencies)
  const privateValues = [accountsUrl, 'https://chatgpt.com']
  let failed: string | undefined
  for (let attempt = 0; attempt < 2; attempt++) {
    if (call.signal.aborted) throw imageError('image_upstream_unavailable')
    const { senderUserId } = call.turn
    const tokens = await accessTokens(
      env,
      dependencies,
      tasks,
      senderUserId,
      failed,
    )
    privateValues.push(tokens.accessToken, tokens.refreshToken, tokens.idToken)
    const { response, url } = await callImageBackend(fetch, tokens, call)
    privateValues.push(url, new URL(url).origin)
    if (response.status !== 401) {
      // The live ChatGPT answer shape is unverified. Read the Images API form.
      return readGeneratedImage(response, privateValues)
    }
    await response.body?.cancel().catch(() => undefined)
    failed = tokens.accessToken
  }
  throw imageError('image_login_refused')
}
