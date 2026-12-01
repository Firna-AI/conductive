// @vitest-environment happy-dom

import { expect, it } from 'vitest'
import { shownRows } from '../mount-test-kit'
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

it('shows an SVG file as a picture in Preview and as its text in Source, with Copy on in both', async () => {
  const made = fakeDecoder()
  const preview = await openFile(svgFile)
  made.at(0)?.draw(200, 100)
  const source = await openFile(svgFile, undefined, 'source')

  expect({
    preview: {
      picture: pictureOf(preview.view.container),
      rows: shownRows(preview.view.container),
      controls: controls(preview.view.container),
    },
    source: {
      decoded: made.length,
      rows: shownRows(source.view.container),
      lines: /\d+ lines/.exec(source.view.container.textContent ?? '')?.[0],
      controls: controls(source.view.container),
    },
  }).toEqual({
    preview: {
      picture: {
        alt: 'logo.svg',
        src: `data:image/svg+xml;base64,${svgBase64}`,
        width: '200px',
        ratio: '200 / 100',
      },
      rows: [],
      controls: { downloads: ['Download logo.svg'], copy: 'on' },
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
  })
})

it('shows an SVG drawing with no size at 300 × 150, and points to Source when the browser cannot draw it', async () => {
  const made = fakeDecoder()
  const sizeless = await openFile(svgFile)
  made.at(0)?.draw(0, 0)
  const broken = await openFile(svgFile)
  made.at(1)?.refuse()

  expect({
    sizeless: pictureOf(sizeless.view.container),
    broken: {
      titles: titles(broken.view.container),
      picture: pictureOf(broken.view.container),
    },
  }).toEqual({
    sizeless: {
      alt: 'logo.svg',
      src: `data:image/svg+xml;base64,${svgBase64}`,
      width: '300px',
      ratio: '300 / 150',
    },
    broken: { titles: ['This drawing cannot show'], picture: null },
  })
})
