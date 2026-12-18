// @vitest-environment happy-dom

import type { ReactElement } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { Store } from '../../app/store'
import { MacApp, type MacWindowState } from '../../shell/mac/mac-app'
import {
  byRole,
  queryByRole,
  queryByText,
} from '../../test-support/dom-queries'
import { messageText, typeMessage } from '../../test-support/message-field'
import { MOUNTED_TEST_TIMEOUT, press, waitFor } from '../../test-support/mount'
import { dictationCopy } from '../../ui/components/chat/dictationCopy'
import {
  refusal,
  spokenAudio,
  textAnswer,
} from '../dictation/dictation-test-kit'
import { mountDictatingChat, stopAt } from './dictation-chat-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

/** The page in the Mac app, as its desktop entry shows it. */
function inMacApp(chat: ReactElement) {
  const window = {
    state: new Store<MacWindowState>({
      mode: 'window',
      canGoBack: false,
      canGoForward: false,
    }),
    back: () => undefined,
    forward: () => undefined,
  }
  return <MacApp window={window}>{chat}</MacApp>
}

/** Whether the page shows this text. */
const shown = (text: string) => queryByText(text) !== null

/** Whether the page shows a button with this name. */
const button = (name: string) => queryByRole('button', name) !== null

/** A chat whose first recording got the answer `response` of the route. */
async function answered(response: Response) {
  const view = await mountDictatingChat()
  await press(view.dictate())
  await press(await view.until(stopAt('0:00')))
  await (await view.request()).answer(response)
  await view.until('Dictate a message')
  return view
}

describe('the notices of Dictate in the chat composer', () => {
  /** A microphone that the browser or macOS blocks. */
  const blocked = new DOMException('Permission denied', 'NotAllowedError')
  test.each([
    {
      problem: 'a blocked microphone in a browser',
      wrap: undefined,
      fault: blocked,
      title: dictationCopy.deniedTitle,
      body: dictationCopy.deniedBrowserBody,
    },
    {
      problem: 'a blocked microphone in the Mac app',
      wrap: inMacApp,
      fault: blocked,
      title: dictationCopy.deniedTitle,
      body: dictationCopy.deniedMacBody,
    },
    {
      problem: 'a microphone that is not there',
      wrap: undefined,
      fault: new DOMException('Requested device not found', 'NotFoundError'),
      title: dictationCopy.unavailableTitle,
      body: dictationCopy.unavailableBody,
    },
    {
      problem: 'a recorder that could not start',
      wrap: undefined,
      fault: 'recorder' as const,
      title: dictationCopy.unavailableTitle,
      body: dictationCopy.unavailableBody,
    },
  ])(
    '$problem shows its notice, the page holds no microphone, and the next press of Dictate asks again and ends the notice',
    async ({ wrap, fault, title, body }) => {
      const view = await mountDictatingChat({ wrap })
      if (fault === 'recorder') view.failRecorder(true)
      else view.block(fault)
      await press(view.dictate())
      await waitFor(() => shown(title), 'the notice')
      const notice = {
        body: shown(body),
        tryAgain: button('Try again'),
        released: view.released(),
      }
      view.failRecorder(false)
      view.block(null)
      await press(view.dictate())
      await view.until(stopAt('0:00'))
      expect({ notice, after: shown(title) }).toEqual({
        notice: { body: true, tryAgain: false, released: true },
        after: false,
      })
    },
  )

  test('a recording with no speech shows its notice without Try again until the next press of Dictate', async () => {
    const view = await answered(textAnswer(''))
    const notice = {
      title: shown(dictationCopy.noSpeechTitle),
      body: shown(dictationCopy.noSpeechBody),
      tryAgain: button('Try again'),
    }
    await press(view.dictate())
    expect({ notice, after: shown(dictationCopy.noSpeechTitle) }).toEqual({
      notice: { title: true, body: true, tryAgain: false },
      after: false,
    })
  })

  test('a failed transcription keeps the recording: Try again sends the same audio again, and its text goes into the field', async () => {
    const view = await answered(refusal(502, 'transcription_failed'))
    const notice = {
      title: shown(dictationCopy.failedTitle),
      discard: button('Discard recording'),
    }
    await press(byRole('button', 'Try again'))
    const again = await view.request(1)
    await again.answer(textAnswer('Add a search field.'))
    await view.until('Dictate a message')
    expect({
      notice,
      again: again.audio,
      text: messageText(view.field),
      after: shown(dictationCopy.failedTitle),
    }).toEqual({
      notice: { title: true, discard: true },
      again: spokenAudio,
      text: 'Add a search field.',
      after: false,
    })
  })

  test('a transcription that meets another dictation of the member keeps the recording with Try again and ×, and × drops it', async () => {
    const view = await answered(refusal(429, 'transcription_in_progress'))
    const notice = {
      title: shown(dictationCopy.busyTitle),
      tryAgain: button('Try again'),
    }
    await press(byRole('button', 'Discard recording'))
    expect({
      notice,
      after: {
        title: shown(dictationCopy.busyTitle),
        tryAgain: button('Try again'),
      },
      sent: view.sent(),
    }).toEqual({
      notice: { title: true, tryAgain: true },
      after: { title: false, tryAgain: false },
      sent: 1,
    })
  })

  test.each([
    { status: 413, code: 'recording_too_large' },
    { status: 415, code: 'recording_type_unsupported' },
  ])(
    'a recording that the route refuses with $status shows the failed notice without Try again and ×, as the recording is gone',
    async ({ status, code }) => {
      await answered(refusal(status, code))
      expect({
        title: shown(dictationCopy.failedTitle),
        tryAgain: button('Try again'),
        discard: button('Discard recording'),
      }).toEqual({ title: true, tryAgain: false, discard: false })
    },
  )

  test('a send of the draft ends the notice of a failed transcription', async () => {
    const view = await answered(refusal(502, 'transcription_failed'))
    typeMessage(view.field, 'Fix the form.')
    await press(view.send())
    expect({
      title: shown(dictationCopy.failedTitle),
      tryAgain: button('Try again'),
    }).toEqual({ title: false, tryAgain: false })
  })
})
