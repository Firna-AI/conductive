import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { agentLoginPath } from '../../src/shared/account'
import { CODEX_RECONNECT_CAUSE } from '../codex-auth/tokens'
import { codexTestTokens } from '../model-gateway/codex-login.test-support'
import { encrypt } from '../security/crypto'
import { createHarness, type TestHarness } from '../test-support/harness'
import { createChatFixture, type ChatFixture } from './harness.test-support'
import {
  preferChatOrgLogin,
  removePersonalLogin,
  saveChatOrgLogin,
} from './org-login.test-support'
import { agentLoginContext } from './queries'
import { messageCommands } from './turn-lifecycle.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(() => harness.reset())
afterAll(() => harness.dispose())

async function sendClaudeTurn(
  fixture: ChatFixture,
  cookie = fixture.ownerCookie,
) {
  const session = await fixture.createSession()
  const runner = await fixture.connect()
  runner.emit({ type: 'runner.ready' })
  await fixture.drain()
  await fixture.send(session.id, 'image-tool-turn', cookie)
  const [command] = messageCommands(runner, 'image-tool-turn')
  if (command?.type !== 'turn') throw new Error('The Claude turn is missing.')
  return command
}

async function savePersonalEndpoint(fixture: ChatFixture) {
  const response = await harness.request(
    agentLoginPath('codex'),
    fixture.ownerCookie,
    {
      method: 'PUT',
      body: JSON.stringify({
        agent: 'codex',
        kind: 'endpoint',
        endpoint: 'https://proxy.example.test/v1',
        secret: 'endpoint-key',
      }),
    },
  )
  expect(response.status).toBe(200)
}

async function saveChatGptSignIn(
  fixture: ChatFixture,
  failureCause: string | null = null,
) {
  const ciphertext = await encrypt(
    JSON.stringify(codexTestTokens('chatgpt-access-token')),
    agentLoginContext(fixture.owner.id, 'codex'),
    harness.env.BOAT_KEY_ENCRYPTION_KEY,
  )
  await harness.env.DB.prepare(
    "UPDATE agent_logins SET kind = 'token', ciphertext = ?, failure_cause = ? WHERE user_id = ? AND agent = 'codex'",
  )
    .bind(ciphertext, failureCause, fixture.owner.id)
    .run()
}

it('sends the image tool flag for the turn sender’s personal OpenAI API key', async () => {
  const fixture = await createChatFixture(harness)
  await removePersonalLogin(harness, fixture.owner.id, 'codex')

  const command = await sendClaudeTurn(fixture, fixture.memberCookie)

  expect(command).toMatchObject({
    message: { sender: { id: fixture.member.id } },
    imageTool: true,
  })
})

it('sends the image tool flag for a usable personal ChatGPT sign-in', async () => {
  const fixture = await createChatFixture(harness)
  await saveChatGptSignIn(fixture)

  expect(await sendClaudeTurn(fixture)).toHaveProperty('imageTool', true)
})

it('sends the image tool flag when the org OpenAI API key overrides a personal endpoint', async () => {
  const fixture = await createChatFixture(harness)
  await savePersonalEndpoint(fixture)
  await saveChatOrgLogin(harness, fixture, { agent: 'codex' })
  await preferChatOrgLogin(harness, fixture, true, 'codex')

  expect(await sendClaudeTurn(fixture)).toHaveProperty('imageTool', true)
})

it('omits the image tool flag when the default Codex login is an own endpoint', async () => {
  const fixture = await createChatFixture(harness)
  await savePersonalEndpoint(fixture)
  await saveChatOrgLogin(harness, fixture, { agent: 'codex' })

  expect(await sendClaudeTurn(fixture)).not.toHaveProperty('imageTool')
})

it('omits the image tool flag after a refused ChatGPT renewal', async () => {
  const fixture = await createChatFixture(harness)
  await saveChatGptSignIn(fixture, CODEX_RECONNECT_CAUSE)

  expect(await sendClaudeTurn(fixture)).not.toHaveProperty('imageTool')
})

it('omits the image tool flag when the turn sender has no Codex login', async () => {
  const fixture = await createChatFixture(harness)
  await removePersonalLogin(harness, fixture.member.id, 'codex')

  const command = await sendClaudeTurn(fixture, fixture.memberCookie)

  expect(command.message.sender.id).toBe(fixture.member.id)
  expect(command).not.toHaveProperty('imageTool')
})

it('warns and sends the turn without the flag when the image login lookup fails', async () => {
  const fixture = await createChatFixture(harness)
  await fixture.observeQueries(async ({ bindings: [targets] }) => {
    if (typeof targets === 'string' && targets.includes('"agent":"codex"'))
      throw new Error('The Codex login lookup failed.')
  })
  await fixture.actor.api.controls.captureWarnings(true)

  expect(await sendClaudeTurn(fixture)).not.toHaveProperty('imageTool')
  expect(await fixture.actor.api.controls.warningCalls()).toContainEqual([
    expect.objectContaining({ kind: 'unexpected_error' }),
  ])
})
