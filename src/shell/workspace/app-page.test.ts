import { describe, expect, test } from 'vitest'
import { previewPath } from '../../shared/previews'
import { FAKE_ORIGIN } from '../../test-support/fixtures/core'
import { appPageOf } from './app-page'
import { previewLinkHref } from './tools/tool-address'

const pageOf = (path: string) => appPageOf(new URL(`${FAKE_ORIGIN}${path}`))

describe('the app page of an address at the app origin', () => {
  test('the launch address of a preview opens the link page of that preview', () => {
    const launch = previewPath('org 1', 'ws/2', 'preview-3')
    expect({
      launch: pageOf(launch),
      hash: pageOf(`${launch}#top`),
      path: pageOf(`${launch}?path=reports%2Findex.html`),
      empty: pageOf(previewPath('org-1', 'ws-2', '')),
      folder: pageOf(`${launch}/`),
    }).toEqual({
      launch: previewLinkHref('org 1', 'ws/2', 'preview-3'),
      hash: previewLinkHref('org 1', 'ws/2', 'preview-3'),
      path: null,
      empty: null,
      folder: null,
    })
  })
})
