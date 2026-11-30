/**
 * The catalogue paths of the diff tabs with the switch between Preview and
 * Diff, from diff tab preview decision 1 C: the diff tab of the mockup of
 * the checkout in Preview and in Diff, the Changes of its branch and the
 * diff of AddressForm.tsx on that branch, the large window of its page
 * after Expand, and the diff tab of README.md in Preview. `paths.diff` is
 * the diff of AddressForm.tsx, a code file, whose tab has no switch.
 */
export const diffPaths = {
  html: 'app/files/diff/html',
  htmlDiff: 'app/files/diff/html/diff',
  htmlChanges: 'app/files/diff/html/changes',
  branchDiff: 'app/files/diff/mockup-branch',
  htmlExpanded: 'app/tools/preview-expanded/diff-html',
  markdown: 'app/files/diff/markdown',
} as const
