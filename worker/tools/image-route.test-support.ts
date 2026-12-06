import { expect, vi } from 'vitest'

import { agentLoginPath } from '../../src/shared/account'
import { MACHINE_PATHS, TOOL_TURN_HEADER } from '../../src/shared/agent-tools'
import { createApp } from '../application'
import {
  createChatFixture,
  MACHINE_ORIGIN,
  WORKSPACE_TOKEN,
} from '../chat/harness.test-support'
import { agentLoginContext } from '../chat/queries'
import {
  messageCommands,
  terminalEvent,
} from '../chat/turn-lifecycle.test-support'
import { fakeCodexTasks } from '../codex-auth/tasks.test-support'
import type { AppEnv, HttpFetch } from '../env'
import {
  codexAccount,
  codexTestTokens,
} from '../model-gateway/codex-login.test-support'
import { codexTokenPaths } from '../model-gateway/paths'
import { encrypt } from '../security/crypto'
import type { TestHarness } from '../test-support/harness'

export const PROMPT = 'A red cube in sunlight'
export const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII='
export const ACCESS_TOKEN = 'chatgpt-access-test-token'
export const REGIONAL_ORIGIN = 'https://regional.chatgpt.com'

export function imageForm(
  input: unknown = { prompt: PROMPT },
  references: readonly Blob[] = [],
) {
  const form = new FormData()
  form.set('request', JSON.stringify(input))
  for (const file of references) form.append('reference', file, 'upload')
  return form
}

export function imageReply(revisedPrompt?: string) {
  return Response.json({
    data: [{ b64_json: PNG, revised_prompt: revisedPrompt }],
  })
}

export function chatGptAccounts(origin = REGIONAL_ORIGIN) {
  return Response.json({
    accounts: [
      {
        id: codexAccount.accountId,
        workspace_backend_origin: origin,
        account_routing_override: 'us',
      },
    ],
  })
}

export async function imageRouteFixture(harness: TestHarness) {
  const fixture = await createChatFixture(harness)
  const session = await fixture.createSession()
  const runner = await fixture.connect()
  runner.emit({ type: 'runner.ready' })
  await fixture.drain()
  const messageId = 'image-route-turn'
  await fixture.send(session.id, messageId, fixture.memberCookie)
  const [turn] = messageCommands(runner, messageId)
  if (turn?.type !== 'turn') throw new Error('The image caller has no turn.')
  runner.emit({
    type: 'turn.started',
    sessionId: session.id,
    turnId: turn.turnId,
    senderId: fixture.member.id,
    choice: turn.message.choice,
    startedAt: fixture.clock.now(),
    messageIds: [messageId],
  })
  await fixture.drain()
  const direct = vi.fn<HttpFetch>().mockImplementation(async (request) => {
    await request.clone().arrayBuffer()
    return imageReply()
  })
  const egress = vi.fn<HttpFetch>().mockImplementation(async (request) => {
    if (new URL(request.url).pathname !== codexTokenPaths.accounts)
      await request.clone().arrayBuffer()
    return new URL(request.url).pathname === codexTokenPaths.accounts
      ? chatGptAccounts()
      : imageReply()
  })
  const env: AppEnv = {
    ...fixture.env,
    WORKSPACES: harness.native.bindings.WORKSPACES,
    CHATGPT_EGRESS: { fetch: egress },
  }
  const tasks = fakeCodexTasks()
  const app = createApp({ fetch: direct, now: fixture.clock.now })
  return {
    ...fixture,
    env,
    direct,
    egress,
    turn,
    apiKey: `secret-${fixture.member.id}-codex`,
    request: (
      body: BodyInit | null = imageForm(),
      options: {
        token?: string | null
        turnId?: string | null
        signal?: AbortSignal
        method?: string
        path?: string
        contentType?: string
      } = {},
    ) => {
      const headers = new Headers({ 'ChatGPT-Account-Id': 'supplied-account' })
      const token =
        options.token === undefined ? WORKSPACE_TOKEN : options.token
      const turnId = options.turnId === undefined ? turn.turnId : options.turnId
      if (token) headers.set('Authorization', `Bearer ${token}`)
      if (turnId) headers.set(TOOL_TURN_HEADER, turnId)
      if (options.contentType) headers.set('Content-Type', options.contentType)
      const init = {
        method: options.method ?? 'POST',
        headers,
        body,
        signal: options.signal,
        duplex: 'half' as const,
      }
      return app.fetch(
        new Request(
          `${MACHINE_ORIGIN}${options.path ?? MACHINE_PATHS.generateImage}`,
          init,
        ),
        env,
        tasks.execution,
      )
    },
    connectChatGpt: async () => {
      const ciphertext = await encrypt(
        JSON.stringify(codexTestTokens(ACCESS_TOKEN)),
        agentLoginContext(fixture.member.id, 'codex'),
        env.BOAT_KEY_ENCRYPTION_KEY,
      )
      await env.DB.prepare(
        "UPDATE agent_logins SET kind = 'token', ciphertext = ? WHERE user_id = ? AND agent = 'codex'",
      )
        .bind(ciphertext, fixture.member.id)
        .run()
    },
    connectEndpoint: async () => {
      const response = await harness.request(
        agentLoginPath('codex'),
        fixture.memberCookie,
        {
          method: 'PUT',
          body: JSON.stringify({
            agent: 'codex',
            kind: 'endpoint',
            endpoint: 'https://endpoint.example.test/v1',
            secret: 'endpoint-key',
          }),
        },
      )
      expect(response.status).toBe(200)
    },
    finish: async () => {
      runner.emit(terminalEvent(turn, 'finished'))
      await fixture.drain()
    },
  }
}
