import type { GenerateImageResponse } from '../../src/shared/generated/GenerateImageResponse'
import { freshCodexLogin } from '../codex-auth/renew'
import { failCodexAccessToken } from '../codex-auth/failure'
import type { CodexTaskOwner } from '../codex-auth/tasks'
import type { CodexTokens } from '../codex-auth/tokens'
import type { AppEnv, AppDependencies, HttpFetch } from '../env'
import { HttpError } from '../http'
import { codexRouting } from '../model-gateway/codex-routing'
import { chatGptEgress, chatGptHost } from '../model-gateway/egress'
import { setCodexAccountHeaders } from '../model-gateway/headers'
import { codexTokenPaths } from '../model-gateway/paths'
import { imageError } from './image-errors'
import {
  chatGptImageRequest,
  dispatchImage,
  fetchImageUpstream,
} from './image-upstream'
import { readGeneratedImage, readImageJson } from './image-upstream-response'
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

interface AccountRoute {
  response: Response
  headers: Headers
  origin: string
}

async function accountRoute(
  fetch: HttpFetch,
  tokens: CodexTokens,
  signal: AbortSignal,
): Promise<AccountRoute> {
  const headers = new Headers({ Accept: 'application/json' })
  setCodexAccountHeaders(headers, tokens)
  const accounts = await fetchImageUpstream(
    fetch,
    new Request(accountsUrl, {
      headers,
      redirect: 'manual',
      signal,
    }),
  )
  if (!accounts.ok) {
    await accounts.body?.cancel().catch(() => undefined)
    return { response: accounts, headers, origin: 'https://chatgpt.com' }
  }
  const value = await readImageJson(accounts, 1_000_000, signal).catch(
    () => null,
  )
  const routing = backend(value, tokens.accountId)
  if (routing.override)
    headers.set('x-openai-account-routing-override', routing.override)
  return { response: accounts, headers, origin: routing.origin }
}

function accountFailure(response: Response): never {
  if (response.status === 403) throw imageError('image_login_refused')
  throw imageError('image_upstream_unavailable')
}

async function markRefusedRenewal(
  env: AppEnv,
  tasks: CodexTaskOwner,
  userId: string,
  accessToken: string,
): Promise<never> {
  const saved = await tasks.run(() =>
    failCodexAccessToken(env, userId, accessToken),
  )
  if (saved) throw imageError('image_login_refused')
  throw imageError('image_upstream_unavailable')
}

async function paidImage(
  fetch: HttpFetch,
  route: AccountRoute,
  tokens: CodexTokens,
  call: ImageToolCall,
) {
  const request = chatGptImageRequest(
    `${route.origin}/backend-api/codex/images`,
    call.input,
    route.headers,
    call.signal,
  )
  return {
    response: await dispatchImage(
      fetch,
      request,
      call.confirmTurn,
      call.input.upload,
    ),
    url: request.url,
    tokens,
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
  const { senderUserId } = call.turn
  let tokens = await accessTokens(env, dependencies, tasks, senderUserId)
  let route = await accountRoute(fetch, tokens, call.signal)
  if (route.response.status === 401) {
    await route.response.body?.cancel().catch(() => undefined)
    tokens = await accessTokens(
      env,
      dependencies,
      tasks,
      senderUserId,
      tokens.accessToken,
    )
    route = await accountRoute(fetch, tokens, call.signal)
    if (route.response.status === 401)
      await markRefusedRenewal(env, tasks, senderUserId, tokens.accessToken)
  }
  if (!route.response.ok) accountFailure(route.response)
  privateValues.push(tokens.accessToken, tokens.refreshToken, tokens.idToken)
  const paid = await paidImage(fetch, route, tokens, call)
  privateValues.push(paid.url, new URL(paid.url).origin)
  if (paid.response.status === 401) {
    await paid.response.body?.cancel().catch(() => undefined)
    if (call.input.resend) throw imageError('image_login_refused')
    const renewed = await accessTokens(
      env,
      dependencies,
      tasks,
      senderUserId,
      tokens.accessToken,
    )
    const renewedRoute = await accountRoute(fetch, renewed, call.signal)
    if (renewedRoute.response.status === 401)
      await markRefusedRenewal(env, tasks, senderUserId, renewed.accessToken)
    if (!renewedRoute.response.ok) accountFailure(renewedRoute.response)
    throw imageError('image_login_renewed')
  }
  return readGeneratedImage(
    paid.response,
    call.signal,
    privateValues,
    call.input.model,
  )
}
