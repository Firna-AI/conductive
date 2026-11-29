import type { Preview } from '../shared/generated/Preview'
import type { PreviewsState } from './previewsState'

// The seek of the preview that an address names. No event announces a new
// preview, such as one that an agent opens, so the list can predate it.

/** Whether a preview is missing: not revoked, and not in `previews`. */
function missing(
  state: PreviewsState,
  previews: readonly Preview[],
  previewId: string,
): boolean {
  return (
    !state.revoked.has(previewId) &&
    !previews.some((preview) => preview.id === previewId)
  )
}

/** The state with a new read of the list. */
function readAgain(state: PreviewsState): PreviewsState {
  return { ...state, load: { state: 'loading' }, read: state.read + 1 }
}

/**
 * The state after an address names a preview. No event announces a new
 * preview, so a loaded list that lacks it reads once more. While a read
 * runs, its answer decides, as `loadedList` says. A revoked preview reads
 * nothing.
 */
export function seekPreview(
  state: PreviewsState,
  previewId: string,
): PreviewsState {
  if (state.load?.state === 'loading') return { ...state, sought: previewId }
  return missing(state, state.previews, previewId) ? readAgain(state) : state
}

/**
 * The state after a list read answers. When an address named a preview
 * while the read ran, and the list lacks it, the list reads once more,
 * because the read may have started before the preview opened. The answer
 * of that read then counts, also when it still lacks the preview.
 */
export function loadedList(
  state: PreviewsState,
  previews: readonly Preview[],
): PreviewsState {
  const { sought } = state
  const next = { ...state, load: null, previews }
  if (sought === null) return next
  const settled = { ...next, sought: null }
  return missing(state, previews, sought) ? readAgain(settled) : settled
}
