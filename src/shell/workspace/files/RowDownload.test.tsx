// @vitest-environment happy-dom

import { act } from 'react'
import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, onTestFinished, test, vi } from 'vitest'
import {
  menuItems,
  rightClick,
} from '../../../chat/components/tab-row-test-kit'
import type { FilesTarget } from '../../../files/navigation'
import {
  byLabel,
  byRole,
  queryAllByRole,
  shownToasts,
} from '../../../test-support/dom-queries'
import { filePaths } from '../../../shared/files'
import { FakeApiServer } from '../../../test-support/fake-api'
import { FAKE_IDS } from '../../../test-support/fixtures/core'
import { FAKE_FILE_PATH } from '../../../test-support/fixtures/tools'
import { MOUNTED_TEST_TIMEOUT, press } from '../../../test-support/mount'
import { openPaletteTab } from '../../palette/palette-test-kit'
import { settle } from '../../test-mount'
import { linkTo } from '../wiring-test-kit'
import { filesHref } from './files-address'

vi.setConfig({ testTimeout: MOUNTED_TEST_TIMEOUT })

const { org, workspace: id } = FAKE_IDS
/** The file of the fixtures that the branch deletes. */
const deleted = 'src/app/checkout/postcodeLookup.ts'

/**
 * The files that the browser download saves, by name. `count` waits until
 * the browser saved that many files.
 */
function recordSaves() {
  const files: Blob[] = []
  const saved: { name: string; file: Blob }[] = []
  const waits: { count: number; release: () => void }[] = []
  vi.spyOn(URL, 'createObjectURL').mockImplementation((file) => {
    if (!(file instanceof Blob)) throw new Error('Only a file gets an address.')
    files.push(file)
    return `blob:saved/${files.length}`
  })
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
  const onClick = (event: Event) => {
    if (!(event.target instanceof HTMLAnchorElement)) return
    event.preventDefault()
    const index = Number(event.target.href.split('/').pop()) - 1
    saved.push({ name: event.target.download, file: files[index] })
    for (const wait of waits) if (saved.length >= wait.count) wait.release()
  }
  document.addEventListener('click', onClick)
  onTestFinished(() => {
    document.removeEventListener('click', onClick)
    vi.restoreAllMocks()
  })
  return {
    saved,
    count: async (count: number) => {
      await act(
        () =>
          new Promise<void>((release) => {
            if (saved.length >= count) release()
            else waits.push({ count, release })
          }),
      )
      await settle()
    },
  }
}

/** The text of each toast that shows. */
const toasts = () => shownToasts().map((toast) => toast.textContent)

/** The link of a row of a list of the right column to `to`. */
function rowLink(view: HTMLElement, list: string, to: FilesTarget) {
  const panel = byLabel('Files and tools', view)
  return linkTo(byLabel(list, panel), filesHref(org, id, to))
}

/** The names of the entries of a zip, with their text. */
async function zipped(file: Blob): Promise<[string, string][]> {
  const entries = unzipSync(new Uint8Array(await file.arrayBuffer()))
  return Object.entries(entries).map(([path, bytes]) => [
    path,
    strFromU8(bytes),
  ])
}

describe('Download in the row menu of the Files panel', () => {
  test('downloads a folder of All files as a zip of the files that download, and says how many files it left out', async () => {
    const { saved, count } = recordSaves()
    const all = filesHref(org, id, { kind: 'list', list: 'all' })
    const { server, view } = await openPaletteTab(all)
    const content = filePaths.content(org, id, FAKE_FILE_PATH)
    const form = await (await server.fetch(content)).json()

    // The first of the two folders named checkout is `src/app/checkout`.
    const [checkout] = queryAllByRole(
      'button',
      'checkout',
      byLabel('All files', view),
    )
    rightClick(checkout)
    const items = menuItems('checkout')
    await press(byRole('menuitem', 'Download as zip'))
    await count(1)

    expect({
      items,
      names: saved.map((entry) => entry.name),
      zip: await zipped(saved[0].file),
      done: toasts(),
    }).toEqual({
      items: [
        { name: 'Add to chat', off: false },
        { name: 'Download as zip', off: false },
        { name: 'Copy path', off: false },
      ],
      names: ['checkout.zip'],
      zip: [
        ['checkout/', ''],
        ['checkout/AddressForm.tsx', form.content],
      ],
      done: ['Downloaded checkout.zip2 files were left out.'],
    })
  })

  test('downloads a file of Changes, and offers no Download on a deleted file', async () => {
    const { saved, count } = recordSaves()
    const changes = filesHref(org, id, { kind: 'list', list: 'changes' })
    const { view } = await openPaletteTab(changes)

    rightClick(rowLink(view, 'Changed files', { kind: 'diff', path: deleted }))
    const deletedItems = menuItems('postcodeLookup.ts')
    await press(byRole('menuitem', 'Copy path'))
    rightClick(
      rowLink(view, 'Changed files', { kind: 'diff', path: FAKE_FILE_PATH }),
    )
    const fileItems = menuItems('AddressForm.tsx')
    await press(byRole('menuitem', 'Download'))
    await count(1)

    expect({
      deletedItems: deletedItems.map((item) => item.name),
      fileItems: fileItems.map((item) => item.name),
      names: saved.map((entry) => entry.name),
    }).toEqual({
      deletedItems: ['Copy path'],
      fileItems: ['Add to chat', 'Download', 'Copy path'],
      names: ['AddressForm.tsx'],
    })
  })

  test('offers no Download on the lists that a stopped cloud computer keeps', async () => {
    const server = new FakeApiServer({ workspaceState: 'stopped' })
    const changes = filesHref(org, id, { kind: 'list', list: 'changes' })
    const { view } = await openPaletteTab(changes, { server })
    const to: FilesTarget = { kind: 'diff', path: FAKE_FILE_PATH }

    rightClick(rowLink(view, 'Changed files', to))

    expect(menuItems('AddressForm.tsx').map((item) => item.name)).toEqual([
      'Copy path',
    ])
  })
})
