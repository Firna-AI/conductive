// @vitest-environment happy-dom

import { act } from 'react'
import { beforeEach, expect, it } from 'vitest'
import imageStyles from '../../ui/components/files/ImageView.module.css'
import { layOut } from '../../test-support/layout'
import { press, shownRows } from '../mount-test-kit'
import type { FileActionTargets } from './file-actions'
import {
  controls,
  fakeDecoder,
  openFile,
  pictureOf,
  titles,
} from './picture-test-kit'

/** A small SVG drawing of 2 × 1 units, and its bytes as base64. */
const svg = '<svg viewBox="0 0 2 1">\n  <rect width="2" height="1" />\n</svg>\n'
const svgBase64 =
  'PHN2ZyB2aWV3Qm94PSIwIDAgMiAxIj4KICA8cmVjdCB3aWR0aD0iMiIgaGVpZ2h0PSIxIiAvPgo8L3N2Zz4K'
const svgFile = {
  path: 'public/logo.svg',
  mediaType: 'image/svg+xml',
  encoding: 'utf-8',
  content: svg,
  sizeBytes: svg.length,
} as const

// A stage that fits a drawing of 200 × 100 px at its own size.
beforeEach(() => layOut(`.${imageStyles.stage}`, { width: 432, height: 400 }))

/** Copy and Download of the page, with each text that Copy wrote. */
function copyTargets() {
  const copied: string[] = []
  const targets: FileActionTargets = {
    writeText: async (text) => {
      copied.push(text)
    },
    download: async () => true,
  }
  return { copied, targets }
}

async function copyText(container: HTMLElement) {
  press(container, 'button', 'Copy the text of logo.svg')
  // The header shows the result of Copy after the clipboard answers.
  await act(async () => {})
}

it('shows an SVG file as a picture in Preview and as its text in Source, and copies its text in both', async () => {
  const made = fakeDecoder()
  const { copied, targets } = copyTargets()
  const preview = await openFile(svgFile, undefined, 'preview', targets)
  made.at(0)?.draw(200, 100)
  await copyText(preview.view.container)
  press(preview.view.container, 'radio', 'Source')
  const source = await openFile(svgFile, undefined, 'source', targets)
  // Copy shows its result for a moment after a press, so read it before.
  const sourceControls = controls(source.view.container)
  await copyText(source.view.container)

  expect({
    preview: {
      picture: pictureOf(preview.view.container),
      rows: shownRows(preview.view.container),
      visited: preview.navigation.visited,
    },
    source: {
      decoded: made.length,
      rows: shownRows(source.view.container),
      lines: /\d+ lines/.exec(source.view.container.textContent ?? '')?.[0],
      controls: sourceControls,
    },
    copied,
  }).toEqual({
    preview: {
      picture: {
        alt: 'logo.svg',
        src: `data:image/svg+xml;base64,${svgBase64}`,
        width: '200px',
        ratio: '200 / 100',
      },
      rows: [],
      visited: [{ kind: 'file', path: 'public/logo.svg', mode: 'source' }],
    },
    source: {
      decoded: 1,
      rows: [
        ['1', '<svg viewBox="0 0 2 1">'],
        ['2', '  <rect width="2" height="1" />'],
        ['3', '</svg>'],
      ],
      lines: '3 lines',
      controls: { downloads: ['Download logo.svg'], copy: 'on' },
    },
    copied: [svg, svg],
  })
})

it('keeps an SVG drawing smooth at two times its own size', async () => {
  const made = fakeDecoder()
  const { view } = await openFile(svgFile)
  // The stage has its size only in the document.
  document.body.append(view.container)
  made.at(0)?.draw(200, 100)
  // The stand-in of `ResizeObserver` gives the size in a microtask.
  await act(async () => {})
  press(view.container, 'button', 'Zoom in')
  press(view.container, 'button', 'Zoom in')

  const box = view.container.querySelector('img')?.parentElement
  expect({
    zoom: view.container.querySelector('[aria-label^="Zoom "][role="img"]')
      ?.textContent,
    sharp: box?.classList.contains(imageStyles.sharp),
  }).toEqual({ zoom: '200%', sharp: false })
})

it('shows an SVG drawing with no size at 300 × 150, and points to Source when the browser cannot draw it', async () => {
  const made = fakeDecoder()
  const sizeless = await openFile(svgFile)
  made.at(0)?.draw(0, 0)
  const broken = await openFile(svgFile)
  made.at(1)?.refuse()
  // A UTF-16 file has no text that Source can show, so the tab offers its
  // download.
  const unreadable = await openFile({
    ...svgFile,
    encoding: 'base64',
    content: '//48AHMAdgBnAC8APgA=',
    sizeBytes: 14,
  })
  made.at(2)?.refuse()

  expect({
    sizeless: pictureOf(sizeless.view.container),
    broken: {
      titles: titles(broken.view.container),
      picture: pictureOf(broken.view.container),
    },
    unreadable: {
      titles: titles(unreadable.view.container),
      controls: controls(unreadable.view.container),
    },
  }).toEqual({
    sizeless: {
      alt: 'logo.svg',
      src: `data:image/svg+xml;base64,${svgBase64}`,
      width: '300px',
      ratio: '300 / 150',
    },
    broken: { titles: ['This drawing cannot show'], picture: null },
    unreadable: {
      titles: ['Download this file to open it'],
      controls: {
        downloads: ['Download logo.svg', 'Download'],
        copy: 'off',
      },
    },
  })
})
