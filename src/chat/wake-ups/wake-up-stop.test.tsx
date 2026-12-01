import { describe, expect, it } from 'vitest'
import { wakeUpTexts } from '../../../docs/mockups/src/fixtures/wakeUps'
import {
  wakeUpScheduled,
  wakeUpTimes,
} from '../../test-support/recorded-wake-ups'
import { ended, turn } from '../components/event-kit'
import { renderChat } from '../components/render-kit'

/** The titles of the cards of the pending wake-ups, in the order of the chat. */
function cards(markup: string): string[] {
  return Array.from(
    markup.matchAll(/<section aria-label="(Wake-up [^"]*)"/g),
    (match) => match[1],
  )
}

describe('a Stop that cancelled the wake-ups of its turn', () => {
  it('ends their cards with the Stop, and its line in the live chat counts them', async () => {
    const { chat, markup, text } = await renderChat({ conversation: 'running' })
    chat.emit(
      wakeUpScheduled('checks', wakeUpTimes.tomorrow, wakeUpTexts.checks),
    )
    chat.emit(
      wakeUpScheduled('reset', wakeUpTimes.afterMidnight, wakeUpTexts.staging),
    )
    chat.emit(
      wakeUpScheduled('early', wakeUpTimes.tomorrowEarly, wakeUpTexts.staging),
    )
    const before = cards(markup())
    chat.emit({
      ...turn,
      type: 'turn.stop-requested',
      requestedById: 'cal',
      cancelledWakeUpIds: ['reset', 'early'],
    })
    // The cards go before the turn ends: the Worker cancelled them.
    const afterStop = cards(markup())
    chat.emit(ended('stopped'))
    expect([before, afterStop, text()]).toEqual([
      [
        'Wake-up tomorrow at 00:30',
        'Wake-up tomorrow at 06:00',
        'Wake-up tomorrow at 09:00',
      ],
      ['Wake-up tomorrow at 09:00'],
      expect.stringContaining('You stopped the agent · 2 wake-ups cancelled'),
    ])
  })

  it('counts them on the line of a loaded history, and the card of an earlier wake-up stays', async () => {
    const { markup, text } = await renderChat({ conversation: 'wake-up-stop' })
    expect([cards(markup()), text()]).toEqual([
      ['Wake-up tomorrow at 09:00'],
      expect.stringContaining('You stopped the agent · 2 wake-ups cancelled'),
    ])
  })
})
