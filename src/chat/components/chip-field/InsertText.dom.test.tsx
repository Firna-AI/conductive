// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, onTestFinished, test } from 'vitest'
import { $getRoot } from 'lexical'
import { pasteMessage, pressInField } from '../../../test-support/message-field'
import { editorOf, selectText } from './attached-field-events'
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

/** Where the caret stands: at the end, or at an offset of a text of the field. */
type Caret = 'end' | { text: string; offset: number }

describe('the spaces around plain text that the composer puts into the field', () => {
  test.each<{ place: string; value: string; caret: Caret; draft: string }>([
    {
      place: 'after a word',
      value: 'Fix',
      caret: 'end',
      draft: 'Fix add a field',
    },
    {
      place: 'after a punctuation mark',
      value: 'Fix the form.',
      caret: 'end',
      draft: 'Fix the form. add a field',
    },
    {
      place: 'before a word',
      value: 'the form',
      caret: { text: 'the form', offset: 0 },
      draft: 'add a field the form',
    },
    {
      place: 'before a punctuation mark, only before the text',
      value: 'Fix the form.',
      caret: { text: 'Fix the form.', offset: 'Fix the form'.length },
      draft: 'Fix the form add a field.',
    },
    {
      place: 'at the start of the field, none',
      value: '',
      caret: 'end',
      draft: 'add a field',
    },
    {
      place: 'after a space, none',
      value: 'Fix ',
      caret: 'end',
      draft: 'Fix add a field',
    },
    {
      place: 'after a new line, none',
      value: 'Fix\n',
      caret: 'end',
      draft: 'Fix\nadd a field',
    },
  ])('one space $place', async ({ value, caret, draft }) => {
    const view = await mountAttachedField({ value })
    if (caret === 'end') caretAtEnd(view.field)
    else selectText(view.field, caret.text, caret.offset, caret.offset)
    act(() => {
      view.handle().insertText('add a field', false)
    })
    expect(view.draft()).toBe(draft)
  })

  test.each([
    {
      side: 'before the caret',
      value: `See ${linked.link}`,
      at: 'end' as const,
      draft: `See ${linked.link} add a field`,
      field: ' add a field',
    },
    {
      side: 'after the caret',
      value: linked.link,
      at: 'start' as const,
      draft: `add a field ${linked.link}`,
      field: 'add a field ',
    },
  ])(
    'a chip $side counts as a word, so the field shows a space between the chip and the text',
    async ({ value, at, draft, field }) => {
      const view = await mountAttachedField({ value, workspaces: listed })
      if (at === 'end') caretAtEnd(view.field)
      else caretAtStart(view.field)
      act(() => {
        view.handle().insertText('add a field', false)
      })
      const chip = view.field.querySelector('[contenteditable="false"]')
      const beside = at === 'end' ? chip?.nextSibling : chip?.previousSibling
      expect({
        draft: view.draft(),
        chips: view.chips(),
        text: beside?.textContent,
      }).toEqual({ draft, chips: [chipName], text: field })
    },
  )
})

/** Puts the caret at the end of the field, as a click after its text does. */
function caretAtEnd(field: HTMLElement) {
  act(() =>
    editorOf(field).update(() => $getRoot().selectEnd(), { discrete: true }),
  )
}

/** Puts the caret at the start of the field. */
function caretAtStart(field: HTMLElement) {
  act(() =>
    editorOf(field).update(() => $getRoot().selectStart(), {
      discrete: true,
    }),
  )
}
