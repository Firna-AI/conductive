import { describe, expect, it } from 'vitest'
import { wakeUpTexts } from '../../../docs/mockups/src/fixtures/wakeUps'
import type { ChatEvent } from '../../shared/chat-events'
import { FAKE_TIME } from '../../test-support/fixtures/core'
import { wakeUpFired } from '../../test-support/recorded-wake-ups'
import {
  closed,
  file,
  first,
  second,
  tabChat,
} from '../state/tab-order-test-kit'
import { shown } from '../state/test-kit'

describe('a closed session that its wake-up opens again', () => {
  it('comes back at the end of the row from the live events, the shown tab stays, and the wake-up line starts its turn', async () => {
    const chat = tabChat([first, second, file])
    await chat.controller.start()
    await chat.controller.select('debounce')
    const record = chat.controller
      .getSnapshot()
      .history.find((session) => session.id === 'postcode')
    if (!record) throw new Error('The fake has no closed postcode session.')
    const at = { sessionId: record.id, turnId: 'turn-wake' }
    const fired = {
      ...wakeUpFired('checks', at.turnId, wakeUpTexts.checks),
      sessionId: record.id,
    }
    // The events of the Worker when the wake-up reopens the session.
    const events: ChatEvent[] = [
      {
        type: 'session.updated',
        session: {
          ...record,
          closedAt: null,
          activeTurnId: at.turnId,
          activeTurnStartedAt: FAKE_TIME,
        },
      },
      fired,
      {
        ...at,
        type: 'turn.started',
        senderId: 'cal',
        choice: record.choice,
        startedAt: FAKE_TIME,
        messageIds: [fired.messageId],
      },
      {
        ...at,
        type: 'tool.updated',
        tool: {
          id: 'checks-read',
          kind: 'run',
          target: 'gh pr checks 482',
          detail: null,
          omittedDetailBytes: 0,
          state: 'running',
        },
      },
    ]
    for (const event of events) chat.emit(event)
    const snapshot = chat.controller.getSnapshot()
    // The tab of each member places the session in its own row and keeps
    // its own shown tab. Only an action of the member saves the view.
    expect({
      view: snapshot.view,
      row: chat.row(),
      shown: snapshot.activeSessionId,
      history: snapshot.history.some((session) => session.id === record.id),
      items: shown(chat.controller, record.id),
    }).toMatchObject({
      view: { tabs: [first, second, file, closed], activeTab: second },
      row: [first, second, file, closed],
      shown: 'debounce',
      history: false,
      items: [
        `wake-up: ${wakeUpTexts.checks}`,
        'tool: gh pr checks 482 running',
      ],
    })
  })
})
