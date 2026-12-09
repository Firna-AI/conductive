import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  type RefObject,
} from 'react'
import type { TabPlaces } from '../../app/tab-places'

/** The scroll offset of a box, down and sideways, as the box gives them. */
export interface ScrollOffset {
  top: number
  left: number
}

/**
 * The scroll offsets of the file and diff tabs of one workspace, by tab and
 * view, and the tab that shows now.
 */
export interface KeptScrollTab {
  places: TabPlaces<ScrollOffset>
  /** The key of the shown tab, such as `file:src/app.ts`. */
  tab: string
}

/** The key of a file or diff tab in the kept offsets. */
export function scrollTabKey(tab: { kind: string; path: string }): string {
  return `${tab.kind}:${tab.path}`
}

/** The tab whose scroll the views keep. Outside a tab, no view keeps it. */
export const KeptScroll = createContext<KeptScrollTab | null>(null)

/**
 * A place that the address of a tab names, such as the lines of a file
 * chip. `key` names the place, so a new key scrolls again. `offset` gives
 * the offset of the place in the box, or null when the box does not hold
 * it.
 */
export interface ScrollAim {
  key: string
  offset: (box: HTMLDivElement) => ScrollOffset | null
}

/**
 * The input of a reader in the box that ends a wait for a saved offset. A
 * click alone, as a screen reader sends it, ends none, but a press that
 * holds a row ends it.
 */
const readerInput = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

/** The row of a press, if any, and its place on the screen before the change. */
interface HeldRow {
  row: HTMLElement | null
  top: number
}

/** The scroll box of a view, and the way to hold one of its rows. */
export interface KeptScrollBox {
  box: RefObject<HTMLDivElement | null>
  /**
   * Keeps `row` at its place on the screen across a change of the content
   * around it, such as lines that show over a pressed gap row. Call it
   * before the change. It ends a wait for the kept offset at once. After
   * the next render, the box scrolls by the distance that the row moved,
   * and the shown tab keeps the new offset. A row that the render removes,
   * or no row, moves nothing.
   */
  hold: (row: HTMLElement | null) => void
}

/** Keeps the offset of `box` as the offset of `view` of the shown tab. */
function keepOffset(tab: KeptScrollTab, view: string, box: HTMLElement) {
  tab.places.set(tab.tab, { top: box.scrollTop, left: box.scrollLeft }, view)
}

/** Scrolls `box` by the distance that the held row moved, while it holds the row. */
function keepRowPlace(box: HTMLElement, held: HeldRow): void {
  if (!held.row || !box.contains(held.row)) return
  const moved = held.row.getBoundingClientRect().top - held.top
  if (moved !== 0) box.scrollTop += moved
}

/**
 * The ref of the scroll box of `view`, such as `code` or `preview`, whose
 * offset the shown tab keeps, down and sideways, because a line of code can
 * be wider than the box. At its mount the box shows the kept offset.
 * Content that grows after the mount, such as a preview with pictures, can
 * be too short for it at first. So the box tries again at each change of
 * size, until it reaches the offset or the reader scrolls. Until then a
 * scroll keeps nothing, so a short box never replaces the kept offset.
 *
 * With `aim`, the box shows the place that the address names in place of
 * the kept offset, and a new key of the aim scrolls again. A new content of
 * the box, such as a change of the file, does not scroll. `hold` keeps a
 * row in its place across a change. The hook is the one owner of the
 * scroll of its box, so the aim, the held row, and the kept offset never
 * race.
 */
export function useKeptScroll(
  view: string,
  aim?: ScrollAim | null,
): KeptScrollBox {
  const tab = useContext(KeptScroll)
  const box = useRef<HTMLDivElement>(null)
  const waiting = useRef(false)
  const held = useRef<HeldRow | null>(null)
  const latestAim = useRef(aim)
  useLayoutEffect(() => {
    latestAim.current = aim
  })
  useLayoutEffect(() => {
    const element = box.current
    if (!tab || !element) return
    const saved = tab.places.get(tab.tab, view) ?? { top: 0, left: 0 }
    // An aim takes the place of the kept offset, so the box waits for none.
    waiting.current = !latestAim.current && (saved.top > 0 || saved.left > 0)
    const restore = () => {
      if (!waiting.current) return
      element.scrollTop = saved.top
      element.scrollLeft = saved.left
      const reached = (now: number, kept: number) => now >= kept - 1
      if (
        reached(element.scrollTop, saved.top) &&
        reached(element.scrollLeft, saved.left)
      ) {
        waiting.current = false
      }
    }
    const keep = () => {
      if (!waiting.current) keepOffset(tab, view, element)
    }
    const stopWaiting = () => {
      waiting.current = false
    }
    restore()
    element.addEventListener('scroll', keep, { passive: true })
    for (const type of readerInput) {
      element.addEventListener(type, stopWaiting, { passive: true })
    }
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(restore)
    observer?.observe(element)
    if (element.firstElementChild) observer?.observe(element.firstElementChild)
    return () => {
      observer?.disconnect()
      element.removeEventListener('scroll', keep)
      for (const type of readerInput) {
        element.removeEventListener(type, stopWaiting)
      }
    }
  }, [tab, view])
  const aimKey = aim?.key ?? null
  useLayoutEffect(() => {
    const element = box.current
    const current = latestAim.current
    if (aimKey === null || !element || !current) return
    const offset = current.offset(element)
    if (!offset) return
    waiting.current = false
    element.scrollTop = offset.top
    element.scrollLeft = offset.left
  }, [aimKey])
  useLayoutEffect(() => {
    const element = box.current
    const row = held.current
    held.current = null
    if (!row || !element) return
    keepRowPlace(element, row)
    if (tab) keepOffset(tab, view, element)
  })
  const hold = useCallback((row: HTMLElement | null) => {
    waiting.current = false
    held.current = { row, top: row?.getBoundingClientRect().top ?? 0 }
  }, [])
  return { box, hold }
}
