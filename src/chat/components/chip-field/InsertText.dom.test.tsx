// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, onTestFinished, test } from 'vitest'
import { pasteMessage, pressInField } from '../../../test-support/message-field'
import { selectText } from './attached-field-events'
import { mountAttachedField } from './attached-field-test-kit'
import { chipName, linked, listed } from './chip-field-test-kit'
import { PASTE_FILE_CHARACTERS } from './pasted-text'

describe('plain text that the composer puts into the message field', () => {
  test('goes in at the caret that the field kept, also after the caret of the page left it, in place of the selected text, with a chip for its workspace link, as one step of undo, and with the focus the caret stands after it', async () => {
    const view = await mountAttachedField({
      value: 'Fix the bug now',
      workspaces: listed,
    })
    selectText(
      view.field,
      'Fix the bug now',
      'Fix '.length,
      'Fix the bug'.length,
    )
    const elsewhere = document.createElement('p')
    elsewhere.textContent = 'The transcript'
    document.body.append(elsewhere)
    onTestFinished(() => elsewhere.remove())
    act(() => {
      view.field.blur()
      document.getSelection()?.selectAllChildren(elsewhere)
    })
    let took = false
    act(() => {
      took = view.handle().insertText(`the form of ${linked.link}`, true)
    })
    const inserted = {
      took,
      draft: view.draft(),
      chips: view.chips(),
      focused: document.activeElement === view.field,
    }
    pasteMessage(view.field, ' first')
    const typed = view.draft()
    pressInField(view.field, 'z', { ctrlKey: true })
    pressInField(view.field, 'z', { ctrlKey: true })
    expect({ inserted, typed, undone: view.draft() }).toEqual({
      inserted: {
        took: true,
        draft: `Fix the form of ${linked.link} now`,
        chips: [chipName],
        focused: true,
      },
      typed: `Fix the form of ${linked.link} first now`,
      undone: 'Fix the bug now',
    })
  })

  test('without the focus goes in at the end of a field with no caret and takes no focus, stays text past the size of a large paste, and a field that takes no change takes none', async () => {
    const view = await mountAttachedField({ attach: 'upload', value: 'See ' })
    const long = 'x'.repeat(PASTE_FILE_CHARACTERS)
    let took = false
    act(() => {
      took = view.handle().insertText(long, false)
    })
    const inserted = {
      took,
      draft: view.draft(),
      attached: view.attached.length,
      focused: document.activeElement === view.field,
    }
    await view.set((owner) => owner.setEditable(false))
    let refused = true
    act(() => {
      refused = !view.handle().insertText('More words', false)
    })
    expect({ inserted, refused, draft: view.draft() }).toEqual({
      inserted: {
        took: true,
        draft: `See ${long}`,
        attached: 0,
        focused: false,
      },
      refused: true,
      draft: `See ${long}`,
    })
  })
})
