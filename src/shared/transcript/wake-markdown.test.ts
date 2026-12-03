import { expect, it } from 'vitest'
import type { ChatEvent } from '../chat-events'
import type { Session } from '../generated/Session'
import type { SessionWatchNotice } from '../generated/SessionWatchNotice'
import { SessionMarkdown } from './session-markdown'
import { markdownFixture } from './session-markdown.test-support'

it('copies a wake as one line of the app with the link that the agent got, and no heading of a sender', () => {
  const { builder, document } = markdownFixture()
  const { id: sessionId, choice } = document.session
  const link = 'https://app.example/orgs/org/workspaces/other/sessions/debounce'
  const notice: SessionWatchNotice = {
    type: 'session.watch-notice',
    watchId: 'watch-1',
    messageId: 'session-watch:watch-1',
    sessionId,
    turnId: 'woken',
    watchedWorkspaceId: 'other',
    watchedSession: { id: 'debounce', link },
    watchedTurnId: 'debounce-turn',
    state: 'finished',
    reason: 'background_work_limit',
  }
  const live = { sessionId, turnId: 'live' }
  const woken = { sessionId, turnId: 'woken' }
  builder.merge(
    [
      notice,
      {
        ...live,
        type: 'turn.completed',
        state: 'finished',
        durationMs: 2_000,
        files: [],
        omittedFileCount: 0,
        userMessageIds: ['live'],
      } as const,
      notice,
      {
        ...woken,
        type: 'turn.started',
        senderId: 'cal',
        choice,
        startedAt: 0,
        messageIds: [notice.messageId],
      } as const,
      {
        ...woken,
        type: 'assistant.completed',
        messageId: 'read',
        text: 'Debounce passed its tests.',
        userMessageIds: [notice.messageId],
      } as const,
    ].map((event, index) => ({
      event,
      eventNumber: 101 + index,
      occurredAt: (101 + index) * 1000,
    })),
  )
  expect(builder.render('concise')).toContain(
    [
      'Partway.',
      '',
      '_Finished in 2s_',
      '',
      '## Agent · GPT-6.1 Sol Extra high',
      '',
      `_A turn finished in <${link}> · Background work stopped at the time limit_`,
      '',
      'Debounce passed its tests.',
      '',
      '_The agent is still working._',
      '',
    ].join('\n'),
  )
})

it('copies no line for a watch that waits, which the record of the session and its updates list', () => {
  const { document } = markdownFixture()
  const link = 'https://app.example/orgs/org/workspaces/other/sessions/debounce'
  const waiting: Session = {
    ...document.session,
    activeTurnId: null,
    activeTurnStartedAt: null,
    waitingWatches: [
      {
        watchId: 'watch-1',
        watchedWorkspaceId: 'other',
        watchedSession: { id: 'debounce', link },
        watchedTurnId: 'debounce-turn',
        createdAt: 2_000,
      },
    ],
  }
  const builder = new SessionMarkdown({
    ...document,
    session: waiting,
    commands: [],
  })
  const turn = { sessionId: waiting.id, turnId: 'hand-off' }
  const events: ChatEvent[] = [
    {
      ...turn,
      type: 'turn.started',
      senderId: 'cal',
      choice: waiting.choice,
      startedAt: 0,
      messageIds: [],
    },
    // The watch call adds the watch to the record while the turn runs.
    {
      type: 'session.updated',
      session: {
        ...waiting,
        activeTurnId: turn.turnId,
        activeTurnStartedAt: 0,
      },
    },
    {
      ...turn,
      type: 'assistant.completed',
      messageId: 'handed-off',
      text: 'This session goes on when its turn ends.',
      userMessageIds: [],
    },
    {
      ...turn,
      type: 'turn.completed',
      state: 'finished',
      durationMs: 18_000,
      files: [],
      omittedFileCount: 0,
      userMessageIds: [],
    },
  ]
  builder.merge(
    events.map((event, index) => ({
      event,
      eventNumber: index + 1,
      occurredAt: (index + 1) * 1000,
    })),
  )
  const expected = [
    '# Untitled',
    '',
    'W-395 · Untitled · https://app.example/orgs/org/workspaces/workspace',
    'Copied 9 November 2026, 18:40 UTC',
    '',
    '## Agent · GPT-6.1 Sol Extra high',
    '',
    'This session goes on when its turn ends.',
    '',
    '_Finished in 18s_',
    '',
  ].join('\n')
  expect([builder.render('concise'), builder.render('full')]).toEqual([
    expected,
    expected,
  ])
})
