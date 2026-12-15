import type { PictureRead } from '../components/chat/chatPictures'
import type { WorkspaceState } from './workspaceState'

/**
 * The pictures of the answers (screenshot decision 2 and stored picture
 * decision 1 C). `shown`: each picture shows, from its stored picture or, while
 * the cloud computer runs, from its file. `loading`: the box of each label
 * shows while the reads run. `not-stored`: the answers came before the app
 * kept stored pictures, so their pictures show only while the cloud computer
 * runs, and else each shows as its link.
 */
export const answerPictureStates = ['shown', 'loading', 'not-stored'] as const

/**
 * The archive states after the 14 days of an archived workspace. The app
 * deleted its cloud computer, or tries again to delete it, and with it the
 * stored pictures of its pictures (stored picture decision 2 B).
 */
const removedStates: ReadonlySet<WorkspaceState['archive']> = new Set([
  'removed',
  'removed-deleting',
])

/** The stored pictures of the pictures of the workspace still exist. */
function keepsCopies(state: WorkspaceState): boolean {
  if (state.pictures === 'not-stored') return false
  return state.sandbox !== 'archived' || !removedStates.has(state.archive)
}

/**
 * What the chat of the workspace reads its answers with. While the cloud
 * computer runs, the chat reads each picture, from its stored picture first.
 * Else it shows the stored pictures, as while the cloud computer is stopped
 * or starts, in a suspended org, and in an archived workspace (stored
 * picture design call 3). An archived workspace has no file lists, so its
 * chat has no tree.
 */
export function chatPicturesOf(state: WorkspaceState): {
  pictures: PictureRead | undefined
  tree: boolean
} {
  const tree = state.sandbox !== 'archived'
  if (state.sandbox === 'ready') {
    return {
      pictures: state.pictures === 'loading' ? 'loading' : 'shown',
      tree,
    }
  }
  return { pictures: keepsCopies(state) ? 'stored' : undefined, tree }
}
