import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'

import { saveGitHubTokens } from '../security/github-tokens'
import {
  createHarness,
  TEST_TIME,
  type TestHarness,
} from '../test-support/harness'
import { continueCheckResult } from './continue-check'
import { continueFixture } from './continue.test-support'

let harness: TestHarness
beforeAll(async () => {
  harness = await createHarness()
})
beforeEach(async () => {
  await harness.reset()
})
afterAll(async () => {
  await harness.dispose()
})

it('stores local commit IDs with the fetch scope closed and uses them after reconstruction', async () => {
  const f = await continueFixture(harness)
  const head = 'a'.repeat(64)
  const base = 'b'.repeat(64)
  f.boat.synchronousOutput = '\0' + `0\n${head}\n${base}\n`
  await f.start()
  const job = await f.advanceTo('check')
  const senders: (string | null | undefined)[] = []
  f.boat.beforeCommand = async () => {
    senders.push(await f.coordinator.credentialSender(job.fetchId))
  }
  await f.coordinator.advance()
  expect(senders).toEqual([null])
  expect(
    f.boat.commands.map((command) => command.includes(job.fetchId)),
  ).toEqual([false])
  expect(await f.active()).toMatchObject({
    phase: 'fetch',
    localCommits: [head, base],
  })

  f.boat.beforeCommand = undefined
  f.reconstruct()
  await f.coordinator.advance()
  const [fetch] = f.boat.commandRequests.filter(({ detached }) => detached)
  expect(fetch.command).toContain('--object-format=sha256')
  expect(fetch.command).toContain('refs/conductive/have/1')
  expect(fetch.command).toContain(head)
  expect(fetch.command).toContain(base)
  await f.finish()
})

it('keeps the local-work reply when commit discovery returns an invalid ID', () => {
  expect(
    continueCheckResult(
      ' M with\nnewline.txt\0\0' + `2\n${'a'.repeat(40)}\n${'z'.repeat(40)}\n`,
    ),
  ).toEqual({
    localWork: { uncommittedFiles: ['with\nnewline.txt'], unpushedCommits: 2 },
    localCommits: undefined,
  })
})

it('grants the clicking member only during its fetch and expires access after completion, cancellation, or reconstruction', async () => {
  const f = await continueFixture(harness)
  for (const end of ['completion', 'cancellation', 'reconstruction'] as const) {
    await f.resetContinue()
    await f.start()
    const job = await f.advanceTo('fetch')
    await expect(f.credential(job.fetchId), end).rejects.toMatchObject({
      code: 'current_turn_required',
    })
    f.boat.commandRunning = true
    await f.coordinator.advance()
    expect(await (await f.credential(job.fetchId)).json(), end).toEqual({
      token: 'member-continue-token',
    })
    if (end === 'completion') f.boat.commandRunning = false
    if (end === 'cancellation') await f.coordinator.cancel()
    if (end === 'reconstruction') f.reconstruct()
    await expect(f.credential(job.fetchId), end).rejects.toMatchObject({
      code: 'current_turn_required',
    })
    await expect(f.credential('arbitrary-job'), end).rejects.toMatchObject({
      code: 'current_turn_required',
    })
    expect(f.boat.commands.join('\n'), end).not.toContain(
      'member-continue-token',
    )
    expect(f.boat.commands.join('\n'), end).not.toContain(
      'owner-continue-token',
    )
    f.boat.commandRunning = false
    await f.finish()
  }
})

it('refuses a Continue credential when membership ends during the real member-token refresh', async () => {
  const f = await continueFixture(harness)
  await f.start()
  const job = await f.advanceTo('fetch')
  f.boat.commandRunning = true
  await f.coordinator.advance()
  await saveGitHubTokens(
    f.env,
    f.member.id,
    {
      accessToken: 'old-token',
      expiresAt: TEST_TIME - 1,
      refreshToken: 'refresh-member',
      refreshExpiresAt: TEST_TIME + 100_000,
    },
    TEST_TIME,
  )
  const originalFetch = f.options.dependencies.fetch
  let refreshes = 0
  f.options.dependencies.fetch = async (request) => {
    if (new URL(request.url).pathname === '/login/oauth/access_token') {
      refreshes++
      await f.env.DB.prepare(
        'DELETE FROM org_members WHERE org_id = ? AND user_id = ?',
      )
        .bind(f.org.id, f.member.id)
        .run()
      return Response.json({
        access_token: 'fresh-member-token',
        expires_in: 28_800,
        refresh_token: 'fresh-refresh',
        refresh_token_expires_in: 15_552_000,
        token_type: 'bearer',
        scope: '',
      })
    }
    return originalFetch(request)
  }
  await expect(f.credential(job.fetchId)).rejects.toMatchObject({
    status: 404,
    code: 'workspace_not_found',
  })
  expect(refreshes).toBe(1)
  f.boat.commandRunning = false
  await f.finish()
})

it.each(['lost', 'missing'] as const)(
  'expires the member scope and retains journal ownership when its fetch process is %s',
  async (state) => {
    const f = await continueFixture(harness)
    await f.start()
    const job = await f.advanceTo('fetch')
    f.boat.commandRunning = true
    await f.coordinator.advance()
    expect(await (await f.credential(job.fetchId)).json()).toEqual({
      token: 'member-continue-token',
    })
    const active = await f.active()
    if (!active || active.processId === null)
      throw new Error('Expected an issued fetch.')
    const processId = active.processId
    const original = f.options.dependencies.fetch
    let loseStatus = true
    f.options.dependencies.fetch = async (request) => {
      if (
        loseStatus &&
        new URL(request.url).pathname.endsWith(`/commands/${processId}`)
      ) {
        loseStatus = false
        return state === 'missing'
          ? Response.json({ ok: false, code: 'not_found' }, { status: 404 })
          : Response.json({
              ok: true,
              success: true,
              type: 'command.status',
              processId,
              status: 'lost',
              running: false,
              exitCode: null,
              timedOut: false,
              more: false,
              stdout: '',
              stderr: '',
              stdoutOffset: 0,
              stderrOffset: 0,
              stdoutNextOffset: 0,
              stderrNextOffset: 0,
            })
      }
      return original(request)
    }
    await f.coordinator.advance()
    expect(await f.active()).toMatchObject({
      id: job.id,
      phase: 'fetch',
      processId: null,
      commandStarted: true,
    })
    await expect(f.credential(job.fetchId)).rejects.toMatchObject({
      code: 'current_turn_required',
    })
    f.boat.commandRunning = false
    await f.finish()
  },
)
