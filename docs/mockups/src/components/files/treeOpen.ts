import {
  withContextOpen,
  withPublicOpen,
  type TreeEntry,
} from '../../fixtures/files'
import type { FileTabView } from './FilesPanel'

/** The open tab whose row All files marks: a file of the tree. */
export function treeTab(open: FileTabView | undefined): TreeEntry['preview'] {
  switch (open) {
    case 'code-lines':
      return 'code'
    case 'code':
    case 'markdown':
    case 'image':
    case 'image-not-drawn':
    case 'svg':
    case 'html':
      return open
    case 'svg-source':
    case 'svg-not-drawn':
      return 'svg'
    case 'html-source':
    case 'html-opening':
    case 'html-older-software':
    case 'html-failed':
      return 'html'
    default:
      return undefined
  }
}

/**
 * The tree with the folder of the open file open: the public folder for an
 * image of the branch, and the context folder for the report.
 */
export function withOpenFolder(
  tree: readonly TreeEntry[],
  open: TreeEntry['preview'],
): readonly TreeEntry[] {
  switch (open) {
    case 'image':
    case 'image-not-drawn':
    case 'svg':
      return withPublicOpen(tree)
    case 'html':
      return withContextOpen(tree)
    default:
      return tree
  }
}
