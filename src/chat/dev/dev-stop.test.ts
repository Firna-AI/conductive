import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  resetDevWindow,
  setupDevWindow,
} from '../../app/dev/attachment-test-kit'
import type { SessionsResponse } from '../../shared/sessions'
import { chatEventsOf } from '../../shared/transcript/session-events'
import { SessionLog } from '../../shared/transcript/session-log'
import { FAKE_IDS, FAKE_TIME, fakeUser } from '../../test-support/fixtures/core'
import { createChatApi } from '../api/client'
import { DevBackend } from './dev-backend'
import { readOptions } from './dev-options'

beforeEach(setupDevWindow)
afterEach(resetDevWindow)

/** The IDs of the watches that wait, of each listed session in order. */
const waitingIn = (list: SessionsResponse) =>
  list.sessions.flatMap((session) =>
    (session.waitingWatches ?? []).map((watch) => watch.watchId),
  )

it('drops the watches that wait at a Stop of their session, and the stop line still names the member who pressed Stop', async () => {
  const backend = await DevBackend.create(
    readOptions('?scenario=wake-waiting-during-turn'),
    { now: () => FAKE_TIME },
  )
  try {
    const chat = createChatApi(backend.client, backend.target)
    // The session that set the watch, whose recorded turn still runs.
    const sessionId = FAKE_IDS.session
    const before = await chat.sessions()
    await chat.interrupt(sessionId, 'turn-3')
    const after = await chat.sessions()
    // An open tab folds the stored and live events of the session.
    const log = new SessionLog()
    log.merge(chatEventsOf(sessionId, backend.stream.history().events))
    const { items, waitingWatches } = log.transcript

    expect({
      before: waitingIn(before),
      after: waitingIn(after),
      shown: waitingWatches,
      stopped: items.flatMap((item) =>
        item.kind === 'stopped' ? [{ turnId: item.turnId, by: item.by }] : [],
      ),
    }).toEqual({
      before: ['debounce-watch'],
      after: [],
      shown: [],
      stopped: [{ turnId: 'turn-3', by: fakeUser.id }],
    })
  } finally {
    backend.dispose()
  }
})
