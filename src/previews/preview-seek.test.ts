import { describe, expect, it } from 'vitest'
import type { WorkspaceEvent } from '../shared/events'
import {
  initialPreviews,
  previewsReducer,
  type PreviewsAction,
  type PreviewsState,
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

/** The read number and the load state, which start and show a list read. */
const readOf = (state: PreviewsState) => ({
  read: state.read,
  loading: state.load?.state === 'loading',
})

describe('the seek of the preview that an address names', () => {
  it('reads once more when the answer of the running read lacks it, and then shows the answer of that read', () => {
    const seeking = reduce({ type: 'seek', previewId: opened.id })
    const lacking = previewsReducer(seeking, {
      type: 'loaded',
      previews: [first],
    })
    const stillLacking = previewsReducer(lacking, {
      type: 'loaded',
      previews: [first],
    })
    expect([readOf(seeking), readOf(lacking), readOf(stillLacking)]).toEqual([
      { read: 1, loading: true },
      { read: 2, loading: true },
      { read: 2, loading: false },
    ])
  })

  it('reads nothing more when the running read holds it, or when it was revoked', () => {
    const holding = reduce(
      { type: 'seek', previewId: opened.id },
      { type: 'loaded', previews: [first, opened] },
    )
    const revoked = reduce(
      { type: 'loaded', previews: [first] },
      { type: 'preview.revoked', previewId: opened.id },
      { type: 'seek', previewId: opened.id },
    )
    expect([readOf(holding), readOf(revoked)]).toEqual([
      { read: 1, loading: false },
      { read: 1, loading: false },
    ])
  })

  it('forgets it when the running read fails, so a later answer reads nothing more for it', () => {
    const failed = reduce(
      { type: 'seek', previewId: opened.id },
      {
        type: 'load-failed',
        error: { code: 'internal', message: 'The list failed.' },
      },
      { type: 'load' },
    )
    const answered = previewsReducer(failed, {
      type: 'loaded',
      previews: [first],
    })
    expect(readOf(answered)).toEqual({ read: 2, loading: false })
  })

  it('reads again at once when the loaded list lacks it, and not when the list holds it', () => {
    const loaded = reduce({ type: 'loaded', previews: [first] })
    expect([
      readOf(previewsReducer(loaded, { type: 'seek', previewId: opened.id })),
      readOf(previewsReducer(loaded, { type: 'seek', previewId: first.id })),
    ]).toEqual([
      { read: 2, loading: true },
      { read: 1, loading: false },
    ])
  })
})
