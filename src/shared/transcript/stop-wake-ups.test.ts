import { describe, expect, it } from 'vitest'

import { readChatEvent } from '../../chat/api/read-chat'
import type { ChatEvent } from '../chat-events'
import type { TurnStopRequester } from '../generated/TurnStopRequester'
import { sessionLink } from '../session-link'
import { SessionMarkdown } from './session-markdown'
import { markdownFixture } from './session-markdown.test-support'
import { emptyTranscript, foldEvent, type Transcript } from './transcript'
import { stoppedNotes, stoppedSummary, type ChatReaders } from './turn-words'

const turn = { sessionId: 'session', turnId: 'turn' }

/** The end of the stopped turn, with the files that its line does not list. */
const stopped = (files: number) =>
  ({
    ...turn,
    type: 'turn.completed',
    state: 'stopped',
    durationMs: 1,
    files: Array.from({ length: files }, (_, index) => ({
      path: `src/file-${index}.ts`,
      change: 'modified' as const,
      added: 1,
      removed: 0,
    })),
    omittedFileCount: 0,
    userMessageIds: [],
  }) as const satisfies ChatEvent

/** A Stop request, as the chat reads the event that the Worker sends. */
function stop(
  requester: TurnStopRequester,
  cancelledWakeUpIds?: readonly string[],
): ChatEvent {
  return readChatEvent({
    ...turn,
    type: 'turn.stop-requested',
    ...requester,
    ...(cancelledWakeUpIds === undefined ? {} : { cancelledWakeUpIds }),
  })
}

function fold(events: readonly ChatEvent[]): Transcript {
  return events.reduce(
    (transcript, event, index) => foldEvent(transcript, event, index + 1),
    emptyTranscript,
  )
}

/** The Markdown of a copy of the session after `events`. */
function copy(events: readonly ChatEvent[]): string {
  const { document } = markdownFixture()
  const builder = new SessionMarkdown({ ...document, commands: [] })
  builder.merge(
    events.map((event, index) => ({
      eventNumber: index + 1,
      occurredAt: index + 1,
      event,
    })),
  )
  return builder.render('full')
}

/** The members of the copy fixture, read by `viewerId`. */
const readers = (viewerId: string): ChatReaders => ({
  viewerId,
  members: [
    { id: 'cal', githubLogin: 'cal', displayName: 'Cal' },
    { id: 'priya', githubLogin: 'priya', displayName: 'Priya Raman' },
  ],
})

describe('the line of a Stop that cancelled wake-ups', () => {
  it.each([
    {
      name: 'two, to the member who stopped',
      by: 'cal',
      ids: ['reset', 'early'],
      viewer: 'cal',
      chat: 'You stopped the agent · 2 wake-ups cancelled',
      copied: 'Cal stopped the agent · 2 wake-ups cancelled',
    },
    {
      name: 'one, to another member',
      by: 'cal',
      ids: ['reset'],
      viewer: 'priya',
      chat: 'Cal stopped the agent · 1 wake-up cancelled',
      copied: 'Cal stopped the agent · 1 wake-up cancelled',
    },
    {
      name: 'two, by a member who left the org',
      by: 'former-member',
      ids: ['reset', 'early'],
      viewer: 'priya',
      chat: 'The agent stopped · 2 wake-ups cancelled',
      copied: 'The agent stopped · 2 wake-ups cancelled',
    },
    {
      name: 'none, for an older event without the list',
      by: 'cal',
      ids: undefined,
      viewer: 'cal',
      chat: 'You stopped the agent',
      copied: 'Cal stopped the agent',
    },
  ])('counts $name, in the chat and in a copy', (row) => {
    const events = [stop({ requestedById: row.by }, row.ids), stopped(0)]
    const summary = stoppedSummary(
      fold(events),
      turn.turnId,
      row.by,
      readers(row.viewer),
    )
    expect([summary, copy(events)]).toEqual([
      row.chat,
      expect.stringContaining(`\n_${row.copied}_\n`),
    ])
  })

  it('names them after the session of a stop through the workspace tools', () => {
    const from = { workspaceId: 'workspace', sessionId: 'source_session' }
    const events = [stop({ requestedBySession: from }, ['reset', 'early'])]
    const link = sessionLink(
      'https://app.example',
      'org',
      'workspace',
      'source_session',
    )
    expect([
      stoppedNotes(fold([...events, stopped(0)]), turn.turnId),
      copy([...events, stopped(0)]),
    ]).toEqual([
      ['2 wake-ups cancelled'],
      expect.stringContaining(
        `_Stopped from <${link}> · 2 wake-ups cancelled_`,
      ),
    ])
  })

  it('counts each wake-up once, also one that a later Stop of the turn names', () => {
    const events = [
      stop({ requestedById: 'cal' }, ['reset', 'early']),
      stop({ requestedById: 'priya' }, ['early', 'later']),
      stopped(0),
    ]
    expect(
      stoppedSummary(fold(events), turn.turnId, 'cal', readers('cal')),
    ).toBe('You stopped the agent · 3 wake-ups cancelled')
  })

  it('comes first, and stays on the line when a late end moves the files beside its duration', () => {
    const events = [
      stop({ requestedById: 'cal' }, ['reset', 'early']),
      stopped(2),
    ]
    const late = foldEvent(fold(events), stopped(2), events.length + 1, true)
    // A late end puts its file row before the stop line.
    expect([
      stoppedNotes(fold(events), turn.turnId),
      late.items.map((item) => item.kind),
      stoppedNotes(late, turn.turnId),
    ]).toEqual([
      ['2 wake-ups cancelled', '2 changed files not listed'],
      ['turn-end', 'stopped'],
      ['2 wake-ups cancelled'],
    ])
  })
})
