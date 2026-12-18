// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { queryByRole, queryByText } from '../../test-support/dom-queries'
import { MOUNTED_TEST_TIMEOUT, press, waitFor } from '../../test-support/mount'
import { dictationCopy } from '../../ui/components/chat/dictationCopy'
import { spokenAudio } from '../dictation/dictation-test-kit'
import { mountDictatingChat, stopAt } from './dictation-chat-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

/** A part of a recording with this many bytes, as the browser gives it. */
const part = (bytes: number) => new Blob([new Uint8Array(bytes)])

/** Whether the page shows this text. */
const shown = (text: string) => queryByText(text) !== null

/** A chat whose recording runs, with the fake recorder of the browser. */
async function recordingChat() {
  const view = await mountDictatingChat()
  await press(view.dictate())
  await view.until(stopAt('0:00'))
  const [recorder] = view.recorders
  if (!recorder) throw new Error('No recorder runs.')
  return { view, recorder }
}

describe('the limits of a recording of Dictate', () => {
  test('a recording stops at the cap of five minutes and goes, and Stop shows the time that is left from 20 seconds before the cap', async () => {
    const view = await mountDictatingChat()
    await press(view.dictate())
    await view.until(stopAt('0:00'))
    await view.advance(279_000)
    const before = view.shows(stopAt('4:39'))
    await view.advance(1_000)
    const left = view.shows(stopAt('0:20 left'))
    await view.advance(19_000)
    const last = { stop: view.shows(stopAt('0:01 left')), sent: view.sent() }
    await view.advance(1_000)
    const request = await view.request()
    expect({
      before,
      left,
      last,
      audio: request.audio,
      spinner: view.shows('Turning your speech into text'),
    }).toEqual({
      before: true,
      left: true,
      last: { stop: true, sent: 0 },
      audio: spokenAudio,
      spinner: true,
    })
  })

  test('a recording that nears the body limit of the route stops early and goes whole, with each of its parts', async () => {
    const { view, recorder } = await recordingChat()
    act(() => recorder.give(part(1_600_000)))
    const records = view.shows(stopAt('0:00'))
    act(() => recorder.give(part(1_600_000)))
    const request = await view.request()
    // Two parts of 1,600,000 bytes, and the 6 bytes of the last part.
    expect({ records, bytes: request.bytes }).toEqual({
      records: true,
      bytes: 3_200_006,
    })
  })

  test.each([
    { place: 'its first part', parts: [5_000_001], last: null },
    {
      place: 'its last part',
      parts: [1_600_000, 1_600_000],
      last: 2_000_000,
    },
  ])(
    'a recording that passes the body limit with $place sends nothing and shows the failed notice without Try again and ×',
    async ({ parts, last }) => {
      const { view, recorder } = await recordingChat()
      if (last !== null) recorder.last = part(last)
      for (const bytes of parts) act(() => recorder.give(part(bytes)))
      await waitFor(
        () =>
          shown(dictationCopy.failedTitle) ||
          shown(dictationCopy.noSpeechTitle) ||
          view.requests.length > 0,
        'the end of the recording',
      )
      expect({
        failed: shown(dictationCopy.failedTitle),
        noSpeech: shown(dictationCopy.noSpeechTitle),
        tryAgain: queryByRole('button', 'Try again') !== null,
        discard: queryByRole('button', 'Discard recording') !== null,
        released: view.released(),
        sent: view.sent(),
      }).toEqual({
        failed: true,
        noSpeech: false,
        tryAgain: false,
        discard: false,
        released: true,
        sent: 0,
      })
    },
  )
})
