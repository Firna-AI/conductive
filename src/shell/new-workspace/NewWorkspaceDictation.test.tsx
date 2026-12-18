// @vitest-environment happy-dom

import { act } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { routes } from '../../app/router'
import { HeldRequests } from '../../app/test-kit'
import {
  fakeDictation,
  textAnswer,
} from '../../chat/dictation/dictation-test-kit'
import { workspacesPath } from '../../shared/workspaces'
import {
  accessibleName,
  byRole,
  queryByRole,
} from '../../test-support/dom-queries'
import { messageText } from '../../test-support/message-field'
import { MOUNTED_TEST_TIMEOUT, waitFor } from '../../test-support/mount'
import { click, press, settle, typeText } from '../test-mount'
import { org } from '../workspace/kept-test-kit'
import {
  dialogIn,
  mainOf,
  messageIn,
  newWorkspaceRow,
  openDialog,
  openTab,
  serverWith,
  sidebarOf,
} from './dialog-test-kit'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

const task = 'Let shoppers save their cart.'

/** A Firna button marks itself off with `aria-disabled`. */
const isOff = (button: Element) =>
  button.getAttribute('aria-disabled') === 'true'

/** The names of the last buttons of `root`, in their order. */
const lastButtons = (root: HTMLElement, count: number) =>
  Array.from(root.querySelectorAll('[role="button"], button'), (button) =>
    accessibleName(button),
  ).slice(-count)

/** Opens the New workspace dialog from the sidebar, with dictation. */
async function dictatingDialog() {
  const server = serverWith('dialog')
  const dictation = fakeDictation({ server })
  const tab = await openTab(server, { wrap: dictation.wrap })
  click(newWorkspaceRow(sidebarOf(tab.view)))
  await settle()
  return { ...dictation, tab, dialog: () => openDialog(tab.view) }
}

describe('Dictate in New workspace', () => {
  test('in the dialog, Dictate stands just before Create, Create waits while a recording runs, and Escape drops the recording before it closes the dialog', async () => {
    const view = await dictatingDialog()
    typeText(messageIn(view.dialog()), task)
    const rest = lastButtons(view.dialog(), 2)
    click(byRole('button', 'Dictate a message', view.dialog()))
    await waitFor(
      () => queryByRole('button', 'Stop recording, 0:00', view.dialog()),
      'the recording',
    )
    const recording = {
      end: lastButtons(view.dialog(), 3),
      createOff: isOff(byRole('button', 'Create', view.dialog())),
    }
    press(messageIn(view.dialog()), 'Escape')
    await settle()
    const open = dialogIn(view.tab.view)
    const escaped = {
      open: open !== null,
      end: open ? lastButtons(open, 2) : [],
      createOff: open ? isOff(byRole('button', 'Create', open)) : null,
      released: view.released(),
    }
    if (open) press(messageIn(open), 'Escape')
    await settle()
    expect({
      rest,
      recording,
      escaped,
      closed: dialogIn(view.tab.view),
      sent: view.requests.length,
    }).toEqual({
      rest: ['Dictate a message', 'Create'],
      recording: {
        end: ['Discard recording', 'Stop recording, 0:00', 'Create'],
        createOff: true,
      },
      escaped: {
        open: true,
        end: ['Dictate a message', 'Create'],
        createOff: false,
        released: true,
      },
      closed: null,
      sent: 0,
    })
  })

  test('a close of the dialog during a recording sends it, and its text goes to the end of the draft that the dialog keeps, after a space', async () => {
    const view = await dictatingDialog()
    typeText(messageIn(view.dialog()), 'Fix the form.')
    click(byRole('button', 'Dictate a message', view.dialog()))
    await waitFor(
      () => queryByRole('button', 'Stop recording, 0:00', view.dialog()),
      'the recording',
    )
    // A press outside the dialog closes it.
    act(() => {
      document.body.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true }),
      )
    })
    await settle()
    const request = await waitFor(
      () => view.requests[0],
      'the recording at the route',
    )
    const closed = {
      dialog: dialogIn(view.tab.view),
      released: view.released(),
    }
    await request.answer(textAnswer('Add a search field.'))
    await settle()
    click(newWorkspaceRow(sidebarOf(view.tab.view)))
    await settle()
    expect({ closed, text: messageText(messageIn(view.dialog())) }).toEqual({
      closed: { dialog: null, released: true },
      text: 'Fix the form. Add a search field.',
    })
  })

  test('on the page, Dictate is off while a create runs', async () => {
    const server = serverWith('page')
    const held = new HeldRequests(server)
    const dictation = fakeDictation({ server })
    const tab = await openTab(server, {
      at: routes.newWorkspace(org),
      fetch: held.fetch,
      wrap: dictation.wrap,
    })
    const main = mainOf(tab.view)
    typeText(messageIn(main), task)
    const dictate = () => byRole('button', 'Dictate a message', main)
    const before = isOff(dictate())
    held.hold('POST', workspacesPath(org))
    click(byRole('button', 'Send', main))
    await settle()
    const during = isOff(dictate())
    held.release('POST', workspacesPath(org))
    await settle()
    expect({ before, during }).toEqual({ before: false, during: true })
  })
})
