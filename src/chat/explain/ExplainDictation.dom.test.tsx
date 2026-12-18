// @vitest-environment happy-dom

import { describe, expect, test, vi } from 'vitest'
import { sessionPaths } from '../../shared/sessions'
import {
  byLabel,
  byRole,
  queryByRole,
  queryByText,
} from '../../test-support/dom-queries'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import {
  asMessageField,
  messageText,
  pressInField,
  typeMessage,
} from '../../test-support/message-field'
import { MOUNTED_TEST_TIMEOUT, press, waitFor } from '../../test-support/mount'
import { dictationCopy } from '../../ui/components/chat/dictationCopy'
import { isOff, stopAt } from '../components/dictation-chat-test-kit'
import {
  fakeDictation,
  refusal,
  spokenAudio,
  textAnswer,
} from '../dictation/dictation-test-kit'
import { mountChat } from './explain-test-kit'
import {
  explained,
  followUpReply,
  nextEvent,
  openFromMark,
} from './popover-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

const { org, workspace } = FAKE_IDS
const quote = 'Manual entry still works'
const title = `Explain "${quote}"`

/**
 * The chat with an explanation, whose tab dictates with the fakes of
 * `fakeDictation`, and whose follow-ups the fake takes.
 */
async function explainedChat() {
  const { events, record } = explained('explain-1', quote)
  const path = sessionPaths.messages(org, workspace, record.id)
  const kit: { dictation?: ReturnType<typeof fakeDictation> } = {}
  const { server } = await mountChat({
    stored: events,
    setup: (fake) => {
      kit.dictation = fakeDictation({ server: fake })
      fake.handle('POST', path, async (request) =>
        Response.json(await followUpReply(request, record, nextEvent(fake)), {
          status: 202,
        }),
      )
    },
    wrap: (chat) => kit.dictation?.wrap(chat) ?? chat,
  })
  const { dictation } = kit
  if (!dictation) throw new Error('The fake dictation is missing.')
  const followUps = () =>
    server.requests.filter(
      (request) =>
        request.method === 'POST' && new URL(request.url).pathname === path,
    ).length
  return { dictation, followUps }
}

/** Shows the explanation in its tab, with Expand of its popover. */
async function expand() {
  const popover = await openFromMark(title, 'Ready')
  await press(byRole('button', 'Expand', popover))
  const tabs = byLabel('Sessions and files')
  await waitFor(
    () => tabs.querySelector('[aria-current="page"]')?.textContent === title,
    'the tab of the explanation',
  )
}

/** Types into the composer of the tab and starts a recording there. */
async function dictateInTab(text: string) {
  typeMessage(asMessageField(byLabel('Message')), text)
  await press(byRole('button', 'Dictate a message'))
  return waitFor(() => queryByRole('button', stopAt('0:00')), 'the recording')
}

describe('Dictate and the popover of an explanation', () => {
  test('the follow-up field waits with Send and Enter while a dictation of its draft runs in its tab, and gets the text before a send', async () => {
    const chat = await explainedChat()
    await expand()
    await dictateInTab('Fix the form.')
    // Back to the parent: the recording of the explanation stops and goes.
    await press(byRole('button', 'Address autocomplete'))
    const request = await waitFor(
      () => chat.dictation.requests[0],
      'the recording at the route',
    )
    const popover = await openFromMark(title, 'Ready')
    const followUp = asMessageField(byRole('textbox', 'Follow-up', popover))
    const waiting = {
      text: messageText(followUp),
      sendOff: isOff(byRole('button', 'Send', popover)),
    }
    pressInField(followUp, 'Enter')
    await request.answer(textAnswer('Add a search field.'))
    await waitFor(
      () => !isOff(byRole('button', 'Send', popover)),
      'Send of the follow-up',
    )
    expect({
      waiting,
      sent: chat.followUps(),
      text: messageText(followUp),
    }).toEqual({
      waiting: { text: 'Fix the form.', sendOff: true },
      sent: 0,
      text: 'Fix the form. Add a search field.',
    })
  })

  test('a send from the popover keeps the recording that a failed try of its draft kept, so its tab still offers Try again', async () => {
    const chat = await explainedChat()
    await expand()
    await press(await dictateInTab('Fix the form.'))
    const first = await waitFor(
      () => chat.dictation.requests[0],
      'the recording at the route',
    )
    await first.answer(refusal(502, 'transcription_failed'))
    await waitFor(
      () => queryByText(dictationCopy.failedTitle),
      'the failed notice',
    )
    await press(byRole('button', 'Address autocomplete'))
    const popover = await openFromMark(title, 'Ready')
    await press(byRole('button', 'Send', popover))
    await waitFor(() => chat.followUps() === 1, 'the follow-up')
    await expand()
    expect({
      notice: queryByText(dictationCopy.failedTitle) !== null,
      tryAgain: queryByRole('button', 'Try again') !== null,
    }).toEqual({ notice: true, tryAgain: true })
    await press(byRole('button', 'Try again'))
    const again = await waitFor(
      () => chat.dictation.requests[1],
      'the kept recording at the route',
    )
    expect(again.audio).toBe(spokenAudio)
  })
})
