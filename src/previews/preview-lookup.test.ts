import { describe, expect, it } from 'vitest'
import type { WorkspaceEvent } from '../shared/events'
import {
  initialPreviews,
  previewsReducer,
  type PreviewsAction,
} from './previewsState'

const first = {
  id: 'preview-1',
  port: 3000,
  url: 'https://a4826b97d1c04f15802c7e9bb2546d30.conductive-previews.test',
  expiresAt: 1_800_086_400_000,
}
const opened = {
  id: 'preview-2',
  port: 8080,
  url: 'https://k7q2m9x4p8w3zr5t.conductive-previews.test',
  expiresAt: 1_800_086_400_000,
}

function reduce(...actions: (PreviewsAction | WorkspaceEvent)[]) {
  return actions.reduce(previewsReducer, initialPreviews)
}

describe('the lookup of a preview that an address names', () => {
  it('adds an open preview to the list and ends the lookup', () => {
    const state = reduce(
      { type: 'loaded', previews: [first] },
      { type: 'lookup', previewId: opened.id },
      { type: 'looked-up', previewId: opened.id, preview: opened },
    )
    expect({ previews: state.previews, lookup: state.lookup }).toEqual({
      previews: [first, opened],
      lookup: null,
    })
  })

  it('adds no preview that a revoke ended during the read, and keeps the current lookup at a stale answer', () => {
    const revoked = reduce(
      { type: 'loaded', previews: [first] },
      { type: 'lookup', previewId: opened.id },
      { type: 'preview.revoked', previewId: opened.id },
      { type: 'looked-up', previewId: opened.id, preview: opened },
    )
    const stale = reduce(
      { type: 'loaded', previews: [first] },
      { type: 'lookup', previewId: 'preview-old' },
      { type: 'lookup', previewId: opened.id },
      { type: 'looked-up', previewId: 'preview-old', preview: null },
    )
    expect({
      revoked: revoked.previews.map((preview) => preview.id),
      stale: stale.lookup,
    }).toEqual({ revoked: [first.id], stale: opened.id })
  })
})
