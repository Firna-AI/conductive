import { expect, it } from 'vitest'
import { FILE_READ_MAX_BYTES } from '../../shared/files'
import { chipPress, hasStoredPicture, picturePress } from './picture-press'

it('opens a shown stored picture while the cloud computer does not run or no file tab can open, and the file tab otherwise', () => {
  const cases = [
    { shows: 'stored', running: true, files: true, listed: true },
    { shows: 'stored', running: false, files: true, listed: true },
    { shows: 'stored', running: false, files: false, listed: true },
    { shows: 'stored', running: true, files: true, listed: false },
    { shows: 'stored', running: false, files: false, listed: false },
    { shows: 'live', running: true, files: true, listed: true },
    { shows: null, running: false, files: true, listed: true },
    { shows: null, running: true, files: true, listed: false },
    { shows: null, running: false, files: false, listed: true },
  ] as const
  expect(cases.map((input) => picturePress(input))).toEqual([
    'file-tab',
    'stored',
    'stored',
    'file-tab',
    'stored',
    'file-tab',
    'file-tab',
    'none',
    'none',
  ])
})

it('opens the stored picture of an attached image only after its message went out, while the cloud computer does not run', () => {
  const sent = { opens: true, running: false, files: true, stored: true }
  const cases = [
    { ...sent, missing: false },
    { ...sent, opens: false, missing: false },
    { ...sent, running: true, missing: false },
    { ...sent, files: false, missing: false },
    { ...sent, missing: true },
    { ...sent, files: false, missing: true },
    { ...sent, stored: false, missing: false },
    { ...sent, files: false, stored: false, missing: false },
  ]
  expect(cases.map((input) => chipPress(input))).toEqual([
    'stored',
    'none',
    'file-tab',
    'stored',
    'file-tab',
    'none',
    'file-tab',
    'none',
  ])
})

it('gives a stored picture to an attached picture file from 1 byte up to the read limit only', () => {
  const files = [
    { name: 'shot.PNG', sizeBytes: FILE_READ_MAX_BYTES },
    { name: 'flow.svg', sizeBytes: 1 },
    { name: 'shot.png', sizeBytes: FILE_READ_MAX_BYTES + 1 },
    { name: 'empty.png', sizeBytes: 0 },
    { name: 'notes.pdf', sizeBytes: 10 },
  ]
  expect(files.map(hasStoredPicture)).toEqual([true, true, false, false, false])
})
