import { diffPaths } from './diffPaths'
import { checkoutMockupChange } from './fixtures/checkoutMockup'
import { changedFiles, type ChangedFile } from './fixtures/files'
import { paths } from './paths'
import type { WorkspaceState } from './screens/workspaceState'

/**
 * The branch that changed the mockup of the checkout too,
 * docs/mockups/checkout.html, beside the five files of Checkout address
 * autocomplete. Its pages are the diff tab of the mockup in Preview, in
 * Diff, and in the large window of Expand, and the Changes of the branch.
 * Each page spreads `mockupBranchState`, the one place that sets these
 * lists. The marketing pictures show the five files, so no other page
 * lists the mockup.
 */

/**
 * The changed files of the branch, as its Changes lists them: the five
 * files, then the mockup. A press on the row of the mockup opens its diff
 * tab in Diff, because a diff tab opens in Diff. The row of AddressForm.tsx
 * opens its diff on this branch, through `mockupBranchPaths`, and the other
 * rows have no drawn diff.
 */
export const mockupBranchChanges: readonly ChangedFile[] = [
  ...changedFiles,
  { ...checkoutMockupChange, diffPage: diffPaths.htmlDiff },
]

/**
 * The page of the branch that each link to a standard page opens on its
 * pages, so the reader stays with its changes: Changes, from its tab and
 * from the back link of a phone, and the diff of AddressForm.tsx, from its
 * row, its tab, and its chip in the chat. `ScreenLink` reads the table
 * through `LinkPages`, as for the limited lists of a large branch. Each
 * other link keeps its standard page: the All files tab, the Files tab of a
 * phone, the kept tab of useAddressAutocomplete.ts, the session tabs, and
 * the Checks tab.
 */
export const mockupBranchPaths: ReadonlyMap<string, string> = new Map([
  [paths.filesChanges, diffPaths.htmlChanges],
  [paths.diff, diffPaths.branchDiff],
])

/** The part of the state that each page of the branch spreads. */
export const mockupBranchState = {
  lists: 'with-mockup',
} as const satisfies Partial<WorkspaceState>
