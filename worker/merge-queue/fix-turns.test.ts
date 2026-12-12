import { afterEach, beforeAll, beforeEach, expect, it } from 'vitest'

import { sessionPaths } from '../../src/shared/sessions'
import { closeSockets } from '../chat/adapter-sockets.test-support'
import { CLAUDE, CODEX } from '../chat/harness.test-support'
import { record, string } from '../chat/inputs'
import {
  OUTER_ORG,
  OUTER_WORKSPACE,
} from '../chat/integration/outer-seed.test-support'
import {
  OuterFakeRunner,
  requestRunner,
} from '../chat/integration/runner-socket.test-support'
import { requireFeatureResult } from '../features/result'
import { orgEnvironmentContext } from '../lifecycle/settings-data'
import { recordRunningEnvironment } from '../lifecycle/start-environment'
import { encrypt } from '../security/crypto'
import { finishTurn, fixFixture, startTurn } from './fix.test-support'
import { FAST_CLAUDE, FAST_CODEX, queueBundle } from './queue.test-support'

let bundle: string
let f: Awaited<ReturnType<typeof fixFixture>>
beforeAll(async () => {
  bundle = await queueBundle()
})
beforeEach(async () => {
  f = await fixFixture(bundle)
})
afterEach(async () => {
  await f?.dispose()
})

it('stores the masked restack label and uses a numbered pull request ref', async () => {
  const secret = 'synthetic-queue-secret'
  await recordRunningEnvironment(
    f.db,
    OUTER_WORKSPACE,
    await encrypt(
      JSON.stringify({ KEY: secret }),
      orgEnvironmentContext(OUTER_ORG),
      f.env.BOAT_KEY_ENCRYPTION_KEY,
    ),
    'cold',
  )
  await f.start({ base: `release-${secret}`, basePullNumber: 4 })
  await f.queue.advanceStartAlarm()
  const [message] = await f.restacks()
  expect(message?.text).not.toContain(secret)
  expect(message?.text).toContain('release-[redacted]')
  expect(message?.text).toContain('git fetch origin refs/pull/4/head')
  expect(message?.text).toContain(
    'git rebase --onto 896a470385279ec0a99c30b956e1b90a64569b45 b8ba8d107d6359017c2537c03d7a2ec48c94d1d9',
  )
})

it('waits for a running turn, then sends each restack turn as the queuer in a new session with the merge queue model and its fast mode', async () => {
  const old = await f.session()
  const actor = f.actor()
  const choice = FAST_CLAUDE
  expect((await f.mergeQueueModel(choice)).status).toBe(200)

  const connected = await requestRunner(f)
  if (!connected.webSocket) throw new Error('The runner socket is missing.')
  try {
    const runner = new OuterFakeRunner(connected.webSocket)
    await runner.inbox.next()
    runner.emit({ type: 'runner.ready' })
    await runner.inbox.next()
    expect(
      (
        await f.post(
          sessionPaths.messages(OUTER_ORG, OUTER_WORKSPACE, old.id),
          {
            id: 'older-message',
            text: 'Already running',
            choice: CLAUDE,
            attachmentIds: [],
          },
        )
      ).status,
    ).toBe(202)
    const command = record(await runner.inbox.next())
    expect(command.type).toBe('turn')
    const turnId = string(command.turnId)
    await startTurn(runner, {
      sessionId: old.id,
      turnId,
      senderId: 'owner',
      choice: CLAUDE,
      startedAt: old.createdAt,
      messageIds: ['older-message'],
    })
    const pending = await f.start()
    await f.queue.advanceStartAlarm(old.createdAt + 24 * 60 * 60 * 1000)
    expect(await f.bar()).toMatchObject({
      state: 'waiting',
      wait: 'active-turn',
    })
    expect((await f.sessions()).map(({ id }) => id)).toEqual([old.id])
    await finishTurn(runner, old.id, turnId, ['older-message'])
    await f.queue.advanceStartAlarm()
    const sent = await f.start()
    expect(sent.state).toBe('sent')
    if (sent.state !== 'sent') throw new Error('The fix was not sent.')
    const sessions = await f.sessions()
    const restack = sessions.find(({ id }) => id !== old.id)
    if (!restack) throw new Error('The queue started no session.')
    expect(sessions).toHaveLength(2)
    expect(restack).toMatchObject({
      title: 'Restack #2',
      choice,
      closedAt: null,
      startedBy: { id: 'member' },
      login: { type: 'personal', userId: 'member' },
    })
    // The first update already holds the title, so no tab shows "Untitled".
    const [created] = await f.sessionUpdates(restack.id)
    expect(created?.title).toBe('Restack #2')
    expect(await runner.waitForTurn(sent.turnId)).toMatchObject({
      sessionId: restack.id,
      message: { id: pending.messageId, choice, sender: { id: 'member' } },
    })
    expect(await actor.writeMergeQueueFix(pending)).toMatchObject({
      ok: true,
      value: { kind: 'accepted', turnId: sent.turnId },
    })
    expect(await f.sessions()).toHaveLength(2)
    expect(await f.messages(restack.id)).toMatchObject([
      {
        id: pending.messageId,
        sessionId: restack.id,
        sender: { id: 'member' },
        choice,
        text: [
          'Pull request #2 is in the merge queue. Fetch `main` with `git fetch origin HEAD`.',
          'Check that `FETCH_HEAD` is at `896a470385279ec0a99c30b956e1b90a64569b45`. If it is at another commit, stop and say so.',
          'Run `git rebase --onto 896a470385279ec0a99c30b956e1b90a64569b45 b8ba8d107d6359017c2537c03d7a2ec48c94d1d9`. Only the commits after the old base move.',
          'Resolve each conflict, run the tests, then push with `git push --force-with-lease --force-if-includes`. If Git refuses the push, stop and report it.',
          'Keep the branch history linear and keep the pull request open.',
        ].join(' '),
      },
    ])
    expect((await f.messages(old.id)).map(({ id }) => id)).toEqual([
      'older-message',
    ])
    await startTurn(runner, {
      sessionId: restack.id,
      turnId: sent.turnId,
      senderId: 'member',
      choice,
      startedAt: restack.createdAt,
      messageIds: [pending.messageId],
    })
    await finishTurn(runner, restack.id, sent.turnId, [pending.messageId])
    await actor.advanceStartAlarm()
    expect(await f.start()).toMatchObject({
      state: 'ended',
      result: { turnId: sent.turnId, state: 'finished' },
    })
    expect(await f.bar()).toMatchObject({ state: 'queued', wait: null })

    const next = await f.start({ id: 'next-restack' })
    await f.queue.advanceStartAlarm()
    const nextSent = await f.start({ id: 'next-restack' })
    expect(nextSent.state).toBe('sent')
    if (nextSent.state !== 'sent') throw new Error('The next fix was not sent.')
    const added = (await f.sessions()).filter(
      ({ id }) => id !== old.id && id !== restack.id,
    )
    expect(added).toHaveLength(1)
    expect(await runner.waitForTurn(nextSent.turnId)).toMatchObject({
      sessionId: added[0]?.id,
      message: { id: next.messageId },
    })
  } finally {
    await closeSockets(connected.webSocket)
  }
})

it('needs no open session, waits for a login for the agent of a saved merge queue model or saved default with no switch to a favourite, then takes the saved default with its fast mode', async () => {
  const closed = await f.session({ ...CLAUDE, model: 'test-claude-closed' })
  expect((await f.close(closed.id)).status).toBe(200)
  // A login of the member serves this favourite, so a switch could send.
  expect((await f.favourites([FAST_CLAUDE])).status).toBe(200)
  expect((await f.defaultModel(FAST_CLAUDE)).status).toBe(200)
  expect((await f.mergeQueueModel(CODEX)).status).toBe(200)
  const pending = await f.start()
  await f.queue.advanceStartAlarm()
  expect(await f.bar()).toMatchObject({ state: 'waiting', wait: 'agent-login' })
  expect((await f.mergeQueueModel(null)).status).toBe(200)
  expect((await f.defaultModel(CODEX)).status).toBe(200)
  await f.queue.advanceStartAlarm()
  expect(await f.bar()).toMatchObject({ state: 'waiting', wait: 'agent-login' })
  expect((await f.sessions()).map(({ id }) => id)).toEqual([closed.id])
  expect((await f.defaultModel(FAST_CLAUDE)).status).toBe(200)
  await f.queue.advanceStartAlarm()
  expect(await f.start()).toMatchObject({
    state: 'sent',
    messageId: pending.messageId,
  })
  expect(await f.bar()).toMatchObject({ state: 'restacking', wait: null })
  const sessions = await f.sessions()
  expect(sessions).toHaveLength(2)
  expect(sessions.find(({ id }) => id !== closed.id)).toMatchObject({
    title: 'Restack #2',
    choice: FAST_CLAUDE,
    closedAt: null,
    startedBy: { id: 'member' },
  })
  expect(await f.restacks()).toMatchObject([
    { id: pending.messageId, sender: { id: 'member' }, choice: FAST_CLAUDE },
  ])
  expect(await f.messages(closed.id)).toEqual([])
})

it('takes the first favourite that the model menu shows and a login of the queuer serves, with fast mode off, when the queuer saved no model and no login serves the app default', async () => {
  // The menu hides a favourite whose model the model list does not hold.
  const unlisted = { ...CODEX, model: 'test-codex-unlisted' }
  const favourites = [FAST_CLAUDE, unlisted, FAST_CODEX, CODEX]
  expect((await f.favourites(favourites)).status).toBe(200)
  await f.removeLogins()
  const pending = await f.start()
  await f.queue.advanceStartAlarm()
  expect(await f.bar()).toMatchObject({ state: 'waiting', wait: 'agent-login' })
  expect(await f.sessions()).toEqual([])
  // The app default is a Claude model, and the member connects only Codex.
  await f.saveLogin('codex')
  await f.queue.advanceStartAlarm()
  expect(await f.start()).toMatchObject({
    state: 'sent',
    messageId: pending.messageId,
  })
  const choice = { ...FAST_CODEX, fast: false }
  expect(await f.sessions()).toMatchObject([
    {
      title: 'Restack #2',
      choice,
      startedBy: { id: 'member' },
      login: { type: 'personal', userId: 'member' },
    },
  ])
  expect(await f.restacks()).toMatchObject([{ id: pending.messageId, choice }])
})

it('keeps the report after a failure and delivers it after workspace eviction', async () => {
  await f.start()
  await f.queue.advanceStartAlarm()
  const sent = await f.start()
  expect(sent.state).toBe('sent')
  if (sent.state !== 'sent') throw new Error('The fix was not sent.')
  const [target] = await f.sessions()
  if (!target) throw new Error('The queue started no session.')
  expect((await f.stop(target.id, sent.turnId)).status).toBe(200)
  await f.db.exec(
    'ALTER TABLE merge_queue_entries RENAME TO hidden_merge_queue_entries',
  )
  try {
    await f.actor().advanceStartAlarm()
  } finally {
    await f.db.exec(
      'ALTER TABLE hidden_merge_queue_entries RENAME TO merge_queue_entries',
    )
  }
  expect(await f.start()).toEqual(sent)
  const before = await f.actor().inspectFeatureConnections()
  const restart = await f.request(
    `/__test/continue-restart?workspace=${encodeURIComponent(OUTER_WORKSPACE)}`,
    { method: 'POST', body: '{}' },
  )
  expect(restart.status).toBe(500)
  await restart.arrayBuffer()
  const after = await f.actor().inspectFeatureConnections()
  expect(after.instance).not.toBe(before.instance)
  await f.actor().advanceStartAlarm()
  const ended = await f.start()
  expect(ended).toMatchObject({
    state: 'ended',
    result: {
      state: 'stopped',
      turnId: sent.turnId,
      messageId: sent.messageId,
    },
  })
  requireFeatureResult(
    await f.queue.reportMergeQueueFix(f.scope, {
      state: 'failed',
      turnId: sent.turnId,
      messageId: sent.messageId,
      endedAt: 1,
    }),
  )
  expect(await f.start()).toEqual(ended)
  expect(await f.actor().readStartAlarm()).toBeNull()
})
