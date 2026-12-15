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

const idsOf = (actions: (PreviewsAction | WorkspaceEvent)[]) =>
  reduce(...actions).previews.map((preview) => preview.id)

describe('a linked preview that the read found open', () => {
  it('joins the list once, and not after a revoke ended it during the read', () => {
    const loaded: PreviewsAction = { type: 'loaded', previews: [first] }
    const found: PreviewsAction = { type: 'found', preview: opened }
    expect({
      added: idsOf([loaded, found]),
      twice: idsOf([loaded, found, found]),
      revoked: idsOf([
        loaded,
        { type: 'preview.revoked', previewId: opened.id },
        found,
      ]),
    }).toEqual({
      added: [first.id, opened.id],
      twice: [first.id, opened.id],
      revoked: [first.id],
    })
  })
})
