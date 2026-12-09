import { diffLineViews } from '../components/files/diffSpecs'

/**
 * The part of the workspace state that shows hidden lines of the diff.
 * `workspaceState.ts` adds it to the state of the screen as an optional
 * property.
 */
export const diffLinesStateProperties = {
  /**
   * The lines of the diff of AddressForm.tsx past Git's hunks: some lines
   * of the gap between its hunks, or the whole file, from decision 1 C of
   * 9 December 2026. Without this property, the diff shows Git's hunks. The
   * property is optional, so every earlier state keeps its props, and
   * Mokly's Changes lists no earlier screen for it.
   */
  diffLines: { enum: diffLineViews },
} as const
