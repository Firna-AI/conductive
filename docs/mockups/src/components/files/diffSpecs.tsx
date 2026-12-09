import { FileDiff } from 'lucide-react'
import { defined } from '../../defined'
import { diffStat } from '../../entries/components/files/DiffStat.mockup'
import { diffView } from '../../entries/components/files/DiffView.mockup'
import {
  addressFormDiff,
  addressFormSomeLines,
  addressFormSource,
} from '../../fixtures/addressFormDiff'
import { maskedDiffPath, seedScriptDiff } from '../../fixtures/maskedFiles'
import { wholeFile, type ShownLines } from './diffGaps'
import type { FileSpec } from './fileSpecs'

/**
 * The lines that a diff with gaps shows, past Git's hunks: some lines of a
 * gap after one press on a gap button, or the whole file after Expand all.
 * Without a value, the diff shows Git's hunks.
 */
export const diffLineViews = ['some-lines', 'whole-file'] as const

export type DiffLineView = (typeof diffLineViews)[number]

/** The lines of each gap of AddressForm.tsx that show in each view. */
function shownLines(lines: DiffLineView | undefined): ShownLines[] | undefined {
  switch (lines) {
    case undefined:
      return undefined
    case 'some-lines':
      return [...addressFormSomeLines]
    case 'whole-file':
      return wholeFile(addressFormDiff, addressFormSource)
  }
}

/**
 * The page of a diff. The diff of AddressForm.tsx has gaps, so its header
 * has Expand all, or Collapse while the whole file shows. The masked seed
 * script is an added file, whose one hunk holds the whole file, so it has
 * no gap buttons and no header control.
 */
export function diffSpec(
  view: 'diff' | 'masked-diff',
  lines?: DiffLineView,
): FileSpec {
  if (view === 'masked-diff') {
    return {
      path: maskedDiffPath,
      icon: FileDiff,
      meta: (
        <diffStat.Component added={6} moklyInstance="diff-stat" removed={0} />
      ),
      content: (
        <diffView.Component hunks={seedScriptDiff} moklyInstance="diff-view" />
      ),
    }
  }
  return {
    path: 'src/app/checkout/AddressForm.tsx',
    icon: FileDiff,
    meta: (
      <diffStat.Component added={38} moklyInstance="diff-stat" removed={6} />
    ),
    content: (
      <diffView.Component
        hunks={addressFormDiff}
        moklyInstance="diff-view"
        newContent={addressFormSource}
        {...defined({ shown: shownLines(lines) })}
      />
    ),
    lines: lines === 'whole-file' ? 'collapse' : 'expand',
  }
}
