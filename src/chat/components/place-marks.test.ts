// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readPlace } from './place-marks'

// The reader's place in a row of the chat, with a browser layout that each
// test gives: a box for each element, and lines of 20 px of 20 characters
// for each text. happy-dom lays out nothing.

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

/** The height of a line of text, in CSS px. */
const lineHeight = 20

/** The characters on each line of text. */
const perLine = 20

/** A box from `top` to `bottom`, 600 px wide. */
const box = (top: number, bottom: number) =>
  DOMRect.fromRect({ y: top, width: 600, height: bottom - top })

/**
 * Builds `html` in the page and lays it out. `tops` gives the box of each
 * element by its ID. The text of an element starts at the top of its box,
 * on lines of 20 px with 20 characters each, unless a chip or a picture
 * holds it.
 */
function layOut(html: string, tops: Record<string, [number, number]>) {
  document.body.innerHTML = html
  const boxOf = (element: Element) => {
    const [top, bottom] = tops[element.id] ?? [0, 0]
    return top === bottom ? new DOMRect() : box(top, bottom)
  }
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      return boxOf(this)
    },
  )
  const lineOf = (node: Text, offset: number) => {
    const element = node.parentElement
    const top = element ? boxOf(element).top : 0
    const line = Math.floor(offset / perLine)
    return box(top + line * lineHeight, top + (line + 1) * lineHeight)
  }
  const lines = (range: Range) => {
    const node = range.startContainer
    if (!(node instanceof Text) || !node.parentElement?.id) return []
    const [start, end] = [range.startOffset, range.endOffset]
    const first = Math.floor(start / perLine)
    const last = Math.floor((end - 1) / perLine)
    return Array.from({ length: last - first + 1 }, (_, index) =>
      lineOf(node, (first + index) * perLine),
    )
  }
  vi.spyOn(Range.prototype, 'getClientRects').mockImplementation(function (
    this: Range,
  ) {
    return lines(this) as unknown as DOMRectList
  })
  vi.spyOn(Range.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Range) {
      const all = lines(this)
      const [first, last] = [all.at(0), all.at(-1)]
      return first && last ? box(first.top, last.bottom) : new DOMRect()
    },
  )
  const row = document.getElementById('row')
  if (!row) throw new Error('The layout has no row')
  return row
}

/** The IDs of the elements of the marks of a place. */
const markIds = (marks: readonly { element: Element }[]) =>
  marks.map(({ element }) => element.id)

describe("the reader's place in a row", () => {
  it('reads the line of text in view before a picture in the same paragraph', () => {
    const text = 'Text of three lines of twenty characters before a picture.'
    const row = layOut(
      `<div id="row"><p id="p">${text}<span data-mention="shot" id="wrap"><a id="shot">Shot</a></span></p></div>`,
      { row: [0, 300], p: [0, 300], wrap: [60, 80], shot: [60, 300] },
    )
    const place = readPlace(row, { top: 25, bottom: 145 })
    const point = place.point?.kind === 'text' ? place.point : null
    expect(point?.node).toBe(document.getElementById('p')?.firstChild)
    expect([point?.offset, point?.top]).toEqual([20, 20])
  })

  it('reaches the second picture of a paragraph that the top of the box cuts, through the span around it', () => {
    const row = layOut(
      '<div id="row"><p id="p"><span data-mention="one" id="wrap-1"><a id="shot-1">One</a></span><span data-mention="two" id="wrap-2"><a id="shot-2">Two</a></span></p></div>',
      {
        row: [0, 480],
        p: [0, 480],
        'wrap-1': [0, 20],
        'shot-1': [0, 240],
        'wrap-2': [240, 260],
        'shot-2': [240, 480],
      },
    )
    const place = readPlace(row, { top: 300, bottom: 420 })
    expect([markIds(place.marks), place.point]).toEqual([
      ['row', 'p', 'wrap-2', 'shot-2'],
      null,
    ])
  })

  it('reaches a picture that the top of the box cuts beside a shorter picture on the same line', () => {
    const row = layOut(
      '<div id="row"><p id="p"><span data-mention="tall" id="wrap-1"><a id="tall">Tall</a></span><span data-mention="short" id="wrap-2"><a id="short">Short</a></span></p></div>',
      {
        row: [0, 240],
        p: [0, 240],
        'wrap-1': [0, 20],
        tall: [0, 240],
        'wrap-2': [0, 20],
        short: [0, 150],
      },
    )
    const place = readPlace(row, { top: 200, bottom: 320 })
    expect(markIds(place.marks)).toEqual(['row', 'p', 'wrap-1', 'tall'])
  })

  it('keeps the next picture under a picture that the top of the box cuts, before the text under them', () => {
    const row = layOut(
      '<div id="row"><p id="line-1"><span data-mention="one" id="wrap-1"><a id="shot-1">One</a></span></p><p id="line-2"><span data-mention="two" id="wrap-2"><a id="shot-2">Two</a></span></p><p id="after">Text under both pictures.</p></div>',
      {
        row: [0, 500],
        'line-1': [0, 240],
        'wrap-1': [0, 20],
        'shot-1': [0, 240],
        'line-2': [240, 480],
        'wrap-2': [240, 260],
        'shot-2': [240, 480],
        after: [480, 500],
      },
    )
    const place = readPlace(row, { top: 100, bottom: 600 })
    const point = place.point?.kind === 'box' ? place.point : null
    expect(point?.element).toBe(document.getElementById('wrap-2'))
    expect(point?.top).toBe(240)
  })

  it('keeps no text under the view, so a picture that fills the view keeps the place', () => {
    const row = layOut(
      '<div id="row"><p id="shot-line"><span data-mention="shot" id="wrap"><a id="shot">Shot</a></span></p><p id="after">Text under the picture.</p></div>',
      {
        row: [0, 260],
        'shot-line': [0, 240],
        wrap: [0, 20],
        shot: [0, 240],
        after: [240, 260],
      },
    )
    const place = readPlace(row, { top: 100, bottom: 220 })
    expect([markIds(place.marks), place.point]).toEqual([
      ['row', 'shot-line', 'wrap', 'shot'],
      null,
    ])
  })
})
