import type { Preview } from '../shared/generated/Preview'
import type { PreviewsState } from './previewsState'

/**
 * The state after the read of a linked preview found it open. It joins the
 * list, unless the list has it or a revoke ended it meanwhile.
 */
export function withFound(
  state: PreviewsState,
  preview: Preview,
): PreviewsState {
  const known =
    state.revoked.has(preview.id) ||
    state.previews.some((each) => each.id === preview.id)
  return known ? state : { ...state, previews: [...state.previews, preview] }
}
