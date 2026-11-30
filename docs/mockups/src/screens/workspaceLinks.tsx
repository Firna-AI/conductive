import type { ReactNode } from 'react'
import { LinkPages } from '../components/common/ScreenLink'
import type { ListState } from '../fixtures/limitedFiles'
import { limitedListPaths } from '../limitedListPaths'
import { mockupBranchPaths } from '../mockupBranch'

/** The table of the pages that the links of the lists open, if any. */
function tableOf(
  lists: ListState | undefined,
): ReadonlyMap<string, string> | undefined {
  switch (lists) {
    case 'limited':
      return limitedListPaths
    case 'with-mockup':
      return mockupBranchPaths
    case 'complete':
    case undefined:
      return undefined
  }
}

/**
 * The links of a workspace screen. While the lists of the workspace are
 * limited, each link to a file page opens its limited page, so the reader
 * stays with the lists of the large branch: the rows and the tabs of the
 * lists, the back links and the Files tab of a phone, the file tabs of the
 * centre column, and the file chips of the chat. While the lists show the
 * change to the mockup of the checkout, each link to Changes and to the
 * diff of AddressForm.tsx opens its page on that branch, as
 * `src/mockupBranch.ts` says. Complete lists keep every page. The registered files panel uses it too, for its own
 * page. Inside a workspace screen, the table of the screen stays, as
 * `LinkPages` says.
 */
export function WorkspaceLinks(props: {
  lists: ListState | undefined
  children: ReactNode
}) {
  const table = tableOf(props.lists)
  if (!table) return props.children
  return <LinkPages table={table}>{props.children}</LinkPages>
}
