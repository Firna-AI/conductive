import { describe, expect, it } from 'vitest'
import { sessionPaths } from '../../shared/sessions'
import { FAKE_IDS } from '../../test-support/fixtures/core'
import { chatFor } from './test-kit'

const id = FAKE_IDS.session
const messages = sessionPaths.messages(FAKE_IDS.org, FAKE_IDS.workspace, id)

describe('the send of a draft while its dictation runs', () => {
  it('waits while the dictation owner of the draft says that a dictation runs, from any view, and goes once it ends', async () => {
    const chat = chatFor({ conversation: 'history' })
    await chat.controller.start()
    chat.controller.setDraft(id, 'Fix the form.')
    const owner = chat.controller.dictationOwner(chat.draftOf(id)?.id ?? '')
    owner.dictating(true)
    await chat.controller.send(id)
    const waiting = {
      dictating: chat.draftOf(id)?.dictating,
      text: chat.draftOf(id)?.text,
      sends: chat.requests('POST', messages).length,
    }
    owner.dictating(false)
    await chat.controller.send(id)
    expect({ waiting, sends: chat.requests('POST', messages).length }).toEqual({
      waiting: { dictating: true, text: 'Fix the form.', sends: 0 },
      sends: 1,
    })
  })
})
