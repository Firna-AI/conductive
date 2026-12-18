// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { byRole } from '../../test-support/dom-queries'
import {
  clearMessage,
  messageText,
  pressInField,
  typeMessage,
} from '../../test-support/message-field'
import { MOUNTED_TEST_TIMEOUT, press, waitFor } from '../../test-support/mount'
import { spokenAudio, textAnswer } from '../dictation/dictation-test-kit'
import { isOff, mountDictatingChat, stopAt } from './dictation-chat-test-kit'
import { debounce } from './tab-drag-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

describe('Dictate in the chat composer', () => {
  test('records with the time on Stop, and at Stop sends the audio and puts its text into the field with the focus, while Send waits from the press to the text, and the microphone goes at Stop', async () => {
    const view = await mountDictatingChat()
    typeMessage(view.field, 'Fix the form. ')
    const rest = view.barEnd(2)
    await press(view.dictate())
    await view.until(stopAt('0:00'))
    await view.advance(12_000)
    const recording = {
      bar: view.barEnd(3),
      sendOff: isOff(view.send()),
      recorder: view.recorders[0]?.options,
      released: view.released(),
    }
    await press(await view.until(stopAt('0:12')))
    // A press of Stop takes the focus from the field in a browser.
    act(() => view.field.blur())
    const request = await view.request()
    const transcribing = {
      spinner: view.shows('Turning your speech into text'),
      sendOff: isOff(view.send()),
      released: view.released(),
    }
    await request.answer(textAnswer('Add a search field.'))
    await view.until('Dictate a message')
    expect({
      rest,
      recording,
      sent: { type: request.type, audio: request.audio },
      transcribing,
      text: messageText(view.field),
      focused: document.activeElement === view.field,
      sendOff: isOff(view.send()),
    }).toEqual({
      rest: ['Dictate a message', 'Send'],
      recording: {
        bar: ['Discard recording', stopAt('0:12'), 'Send'],
        sendOff: true,
        recorder: {
          mimeType: 'audio/webm;codecs=opus',
          audioBitsPerSecond: 64_000,
        },
        released: false,
      },
      sent: { type: 'audio/webm;codecs=opus', audio: spokenAudio },
      transcribing: { spinner: true, sendOff: true, released: true },
      text: 'Fix the form. Add a search field.',
      focused: true,
      sendOff: false,
    })
  })

  test('Send waits while the browser asks for the microphone, and the recording starts when the member allows it', async () => {
    const view = await mountDictatingChat()
    typeMessage(view.field, 'Fix the form.')
    const allow = view.holdMicrophone()
    await press(view.dictate())
    const asking = {
      sendOff: isOff(view.send()),
      dictate: view.shows('Dictate a message'),
    }
    await allow()
    await view.until(stopAt('0:00'))
    expect({ asking, sendOff: isOff(view.send()) }).toEqual({
      asking: { sendOff: true, dictate: true },
      sendOff: true,
    })
  })

  test('Escape in the field and × drop a recording: nothing goes, Dictate comes back, and the microphone goes', async () => {
    const view = await mountDictatingChat()
    typeMessage(view.field, 'Fix the form.')
    await press(view.dictate())
    await view.until('Discard recording')
    const escape = pressInField(view.field, 'Escape')
    const escaped = {
      kept: escape.defaultPrevented,
      dictate: view.shows('Dictate a message'),
      released: view.released(),
    }
    await press(view.dictate())
    await press(await view.until('Discard recording'))
    await view.advance(2_000)
    expect({
      escaped,
      discarded: {
        dictate: view.shows('Dictate a message'),
        released: view.released(),
      },
      text: messageText(view.field),
      sent: view.sent(),
    }).toEqual({
      escaped: { kept: true, dictate: true, released: true },
      discarded: { dictate: true, released: true },
      text: 'Fix the form.',
      sent: 0,
    })
  })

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

  test('a recording that nears the body limit of the route stops and goes with the parts that fit in the limit', async () => {
    const view = await mountDictatingChat()
    await press(view.dictate())
    await view.until(stopAt('0:00'))
    const [recorder] = view.recorders
    if (!recorder) throw new Error('No recorder runs.')
    act(() => recorder.give(new Blob([new Uint8Array(1_600_000)])))
    const records = view.shows(stopAt('0:00'))
    // The part of the end would pass the limit of 5,000,000 bytes.
    recorder.last = new Blob([new Uint8Array(2_000_000)])
    act(() => recorder.give(new Blob([new Uint8Array(1_600_000)])))
    const request = await view.request()
    expect({ records, bytes: request.bytes }).toEqual({
      records: true,
      bytes: 3_200_000,
    })
  })

  test('on a phone, Dictate takes the place of Send while the draft is empty, a recording and its transcription keep that place until the text goes in, and the text takes no focus', async () => {
    const view = await mountDictatingChat({ viewport: 'mobile' })
    const empty = view.barEnd(1)
    typeMessage(view.field, 'Fix')
    const draft = view.barEnd(1)
    clearMessage(view.field)
    act(() => view.field.blur())
    await press(view.dictate())
    await view.until(stopAt('0:00'))
    typeMessage(view.field, 'Also ')
    act(() => view.field.blur())
    const recording = view.barEnd(2)
    await press(await view.until(stopAt('0:00')))
    const request = await view.request()
    const transcribing = view.barEnd(1)
    await request.answer(textAnswer('add a search field.'))
    await view.until('Send')
    expect({
      empty,
      draft,
      recording,
      transcribing,
      inserted: view.barEnd(1),
      text: messageText(view.field),
      focused: document.activeElement === view.field,
    }).toEqual({
      empty: ['Dictate a message'],
      draft: ['Send'],
      recording: ['Discard recording', stopAt('0:00')],
      transcribing: ['Turning your speech into text'],
      inserted: ['Send'],
      text: 'Also add a search field.',
      focused: false,
    })
  })

  test.each([
    { browser: 'has no MediaRecorder', options: { recorder: false } as const },
    {
      browser: 'records neither WebM nor MP4',
      options: { types: ['audio/ogg;codecs=opus'] },
    },
  ])('shows no Dictate in a browser that $browser', async ({ options }) => {
    const view = await mountDictatingChat(options)
    expect({
      dictate: view.shows('Dictate a message'),
      end: view.barEnd(1),
    }).toEqual({ dictate: false, end: ['Send'] })
  })

  test('a switch of session tab stops the recording and sends it, its text goes to the end of its own draft after a space, and Dictate stays off in the other session until the text comes', async () => {
    const view = await mountDictatingChat()
    typeMessage(view.field, 'Fix the form.')
    await press(view.dictate())
    await view.until(stopAt('0:00'))
    await press(byRole('button', debounce))
    const request = await view.request()
    const switched = {
      released: view.released(),
      dictateOff: isOff(view.dictate()),
      text: messageText(view.field),
    }
    await request.answer(textAnswer('Add a search field.'))
    await waitFor(() => !isOff(view.dictate()), 'Dictate at rest')
    const other = messageText(view.field)
    await press(byRole('button', 'Address autocomplete'))
    expect({ switched, other, own: messageText(view.field) }).toEqual({
      switched: { released: true, dictateOff: true, text: '' },
      other: '',
      own: 'Fix the form. Add a search field.',
    })
  })
})
