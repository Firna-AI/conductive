import { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { TabPlaces } from '../../app/tab-places'
import type { GapButton } from '../../ui/components/files/diffLinesCopy'
import { KeptScroll } from '../ui/kept-scroll'
import { diffGaps, type DiffGaps, type DiffTexts } from './diff-gaps'
import type { DiffRow } from './parse-patch'
import {
  allLines,
  hunksOnly,
  keptFor,
  linesControl,
  showMore,
  shownOf,
  type GapShown,
  type ShownLines,
} from './shown-lines'

/** The hidden lines of a diff page, and the actions that show them. */
export interface DiffLines {
  gaps: DiffGaps | null
  /** The shown lines of each gap, by its index. */
  shown: readonly GapShown[]
  onShow: (gap: number, button: GapButton) => void
  /** Expand all, Collapse, or no control when no line hides. */
  control: 'expand' | 'collapse' | null
  onControl: () => void
}

/**
 * The shown lines of a diff tab. Inside the `KeptScroll` context, such as
 * a tab of the desktop centre, `places` keeps them by the key of the tab,
 * beside its scroll offset, so the page of the tab starts with them after
 * a tab switch. Outside it, such as on a phone, the page keeps them while
 * it shows. A new diff keeps only the shown lines that still touch the top
 * or the bottom of one of its gaps.
 */
export function useDiffLines(
  places: TabPlaces<ShownLines>,
  diff: DiffTexts | null,
  rows: readonly DiffRow[],
): DiffLines {
  const tab = useContext(KeptScroll)?.tab ?? null
  const [saved, setSaved] = useState<ShownLines>(
    () => (tab === null ? null : places.get(tab)) ?? hunksOnly,
  )
  const gaps = useMemo(() => (diff ? diffGaps(diff, rows) : null), [diff, rows])
  const [seen, setSeen] = useState(gaps)
  if (seen !== gaps) {
    setSeen(gaps)
    if (gaps) setSaved(keptFor(saved, gaps))
  }
  useEffect(() => {
    if (tab !== null) places.set(tab, saved)
  }, [places, tab, saved])
  const shown = useMemo(() => (gaps ? shownOf(saved, gaps) : []), [gaps, saved])
  const control = gaps ? linesControl(gaps, shown) : null
  const onShow = useCallback(
    (gap: number, button: GapButton) => {
      if (gaps) setSaved(showMore(gaps, shown, gap, button))
    },
    [gaps, shown],
  )
  const onControl = useCallback(
    () => setSaved(control === 'collapse' ? hunksOnly : allLines),
    [control],
  )
  return { gaps, shown, onShow, control, onControl }
}
