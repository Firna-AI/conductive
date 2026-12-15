// @vitest-environment happy-dom

import { describe, expect, test } from 'vitest'
import { press } from '../../test-support/mount'
import { openedPicture, storedShot } from '../links/stored-picture-test-kit'
import { message, mountChip, screenshot } from './stored-chip-test-kit'

const key = { kind: 'attachment', fileId: 'file-shot' } as const

describe('the chip of an attached image', () => {
  test('opens its stored picture with no resume while the cloud computer does not run, also in an archived workspace', async () => {
    const outcomes = []
    for (const files of [true, false]) {
      const view = await mountChip(message(await screenshot()), {
        running: false,
        files,
      })
      const tag = view.chip().tagName
      await press(view.chip())
      await view.stored.answer(0, storedShot)
      view.decoded[0]?.draw(390, 844)
      outcomes.push({
        files,
        tag,
        asked: view.stored.asked(),
        opened: view.opened,
        dialog: openedPicture(view.container)?.name,
      })
      await view.rerender(null)
    }
    const asked = [key]
    expect(outcomes).toEqual([
      {
        files: true,
        tag: 'BUTTON',
        asked,
        opened: [],
        dialog: 'Login screen.png',
      },
      {
        files: false,
        tag: 'BUTTON',
        asked,
        opened: [],
        dialog: 'Login screen.png',
      },
    ])
  })

  test('without a stored picture, opens the file tab, or nothing from then on in an archived workspace', async () => {
    const outcomes = []
    for (const files of [true, false]) {
      const shot = await screenshot()
      const view = await mountChip(message(shot), { running: false, files })
      await press(view.chip())
      await view.stored.answer(0, { status: 'missing' })
      outcomes.push({
        files,
        opened: view.opened,
        tag: view.chip().tagName,
        dialog: openedPicture(view.container),
      })
      await view.rerender(null)
    }
    const path = (await screenshot()).path
    expect(outcomes).toEqual([
      { files: true, opened: [path], tag: 'A', dialog: null },
      { files: false, opened: [], tag: 'SPAN', dialog: null },
    ])
  })

  test('after a failed read, opens nothing and reads again at the next press', async () => {
    const view = await mountChip(message(await screenshot()), {
      running: false,
      files: true,
    })
    await press(view.chip())
    await view.stored.answer(0, { status: 'failed' })
    const failed = {
      tag: view.chip().tagName,
      opened: [...view.opened],
      dialog: openedPicture(view.container),
    }
    await press(view.chip())
    expect({ failed, asked: view.stored.asked() }).toEqual({
      failed: { tag: 'BUTTON', opened: [], dialog: null },
      asked: [key, key],
    })
  })

  test('opens the file tab when the browser cannot draw its stored picture, and from then on, or nothing in an archived workspace', async () => {
    const outcomes = []
    for (const files of [true, false]) {
      const view = await mountChip(message(await screenshot()), {
        running: false,
        files,
      })
      await press(view.chip())
      await view.stored.answer(0, storedShot)
      view.decoded[0]?.refuse()
      outcomes.push({
        files,
        opened: view.opened,
        tag: view.chip().tagName,
        dialog: openedPicture(view.container),
      })
      await view.rerender(null)
    }
    const path = (await screenshot()).path
    expect(outcomes).toEqual([
      { files: true, opened: [path], tag: 'A', dialog: null },
      { files: false, opened: [], tag: 'SPAN', dialog: null },
    ])
  })

  test('opens the file tab while the cloud computer runs, or for an empty file or a file over the read limit, and nothing while its message waits', async () => {
    const large = await screenshot(5_242_881)
    const cases = [
      { name: 'running', sent: message(await screenshot()), running: true },
      { name: 'empty', sent: message(await screenshot(0)), running: false },
      { name: 'over the limit', sent: message(large), running: false },
      {
        name: 'waiting',
        sent: message(await screenshot(), 'queued'),
        running: false,
      },
    ]
    const outcomes = []
    for (const { name, sent, running } of cases) {
      const view = await mountChip(sent, { running, files: true })
      const tag = view.chip().tagName
      await press(view.chip())
      outcomes.push({ name, tag, opened: view.opened.length })
      outcomes.push({ name, asked: view.stored.asked().length })
      await view.rerender(null)
    }
    expect(outcomes).toEqual([
      { name: 'running', tag: 'A', opened: 1 },
      { name: 'running', asked: 0 },
      { name: 'empty', tag: 'A', opened: 1 },
      { name: 'empty', asked: 0 },
      { name: 'over the limit', tag: 'A', opened: 1 },
      { name: 'over the limit', asked: 0 },
      { name: 'waiting', tag: 'SPAN', opened: 0 },
      { name: 'waiting', asked: 0 },
    ])
  })
})
