import type { Preview } from '../shared/generated/Preview'
import type { PreviewsState } from './previewsState'

/**
 * The state after the read of one preview ended. An open preview joins the
 * list, unless the list has it or a revoke ended it meanwhile. Only the
 * answer for the current lookup ends it.
 */
export function lookedUp(
  state: PreviewsState,
  previewId: string,
  preview: Preview | null,
): PreviewsState {
  const lookup = state.lookup === previewId ? null : state.lookup
  const known =
    preview === null ||
    state.revoked.has(preview.id) ||
    state.previews.some((each) => each.id === preview.id)
  return {
    ...state,
    lookup,
    previews: known ? state.previews : [...state.previews, preview],
  }
}
