// @vitest-environment happy-dom

import { describe, expect, onTestFinished, test, vi } from 'vitest'
import { byLabel, byRole, queryByRole } from '../../test-support/dom-queries'
import { FAKE_TIME } from '../../test-support/fixtures/core'
import {
  asMessageField,
  messageText,
  typeMessage,
} from '../../test-support/message-field'
import {
  holdAnimationFrames,
  mount,
  MOUNTED_TEST_TIMEOUT,
  press,
  waitFor,
} from '../../test-support/mount'
import { fakeDictation, textAnswer } from '../dictation/dictation-test-kit'
import { sessionState } from '../state/chat-snapshot'
import type { ChatController } from '../state/controller'
import { readyChat } from '../state/draft-files.test-support'
import { WorkspaceChatView } from '../WorkspaceChat'
import { isOff, stopAt } from './dictation-chat-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

/** The ID of the draft that the chat of `controller` shows. */
function shownDraftId(controller: ChatController): string {
  const snapshot = controller.getSnapshot()
  return sessionState(snapshot, snapshot.activeSessionId ?? '').draft.id
}

/** The message field of the chat that shows. */
const field = () => asMessageField(byLabel('Message'))

describe('the draft of a dictation', () => {
  test('a dictation of one workspace never reaches the field of another workspace whose draft has the same local ID, and that composer shows no state of it', async () => {
    holdAnimationFrames()
    const a = await readyChat()
    const b = await readyChat()
    onTestFinished(a.controller.stop)
    onTestFinished(b.controller.stop)
    const dictation = fakeDictation({ server: a.server })
    const chat = (controller: ChatController) =>
      dictation.wrap(
        <WorkspaceChatView
          clock={{ now: () => FAKE_TIME }}
          controller={controller}
          viewport="desktop"
        />,
      )
    const view = await mount(chat(a.controller))
    typeMessage(field(), 'Fix the form.')
    await press(byRole('button', 'Dictate a message'))
    await press(
      await waitFor(
        () => queryByRole('button', stopAt('0:00')),
        'the recording',
      ),
    )
    const request = await waitFor(
      () => dictation.requests[0],
      'the recording at the route',
    )
    // The member opens workspace B while A's speech turns into text.
    await view.rerender(chat(b.controller))
    const dictateInB = queryByRole('button', 'Dictate a message')
    const inB = {
      spinner: queryByRole('button', 'Turning your speech into text') !== null,
      dictateOff: dictateInB === null ? null : isOff(dictateInB),
    }
    await request.answer(textAnswer('Add a search field.'))
    await waitFor(
      () => !isOff(byRole('button', 'Dictate a message')),
      'Dictate at rest in B',
    )
    const textOfB = messageText(field())
    await view.rerender(chat(a.controller))
    expect({
      sameIds: shownDraftId(a.controller) === shownDraftId(b.controller),
      inB,
      textOfB,
      textOfA: messageText(field()),
    }).toEqual({
      sameIds: true,
      inB: { spinner: false, dictateOff: true },
      textOfB: '',
      textOfA: 'Fix the form. Add a search field.',
    })
  })
})
