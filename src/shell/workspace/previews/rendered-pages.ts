import { useState } from 'react'

/**
 * The kept pages whose frames the chat renders. The page that shows is
 * always one of them. Each other page stays only while its frame has
 * stayed rendered since its last show and `stays` holds for it, such as
 * while a tab of its path is open and its files preview lives. A page that
 * left, or that these frames never showed, waits for its next show. So no
 * hidden frame starts a page that no tab shows: not when a tab of its path
 * opens again in Diff or Source, and not when the frames mount again, as
 * when the window comes back from the width of a phone.
 */
export function useRenderedPages<Page extends { path: string }>(
  pages: readonly Page[],
  shown: string | null,
  stays: (page: Page) => boolean,
): Page[] {
  const [rendered, setRendered] = useState<ReadonlySet<string>>(() => new Set())
  const kept = pages.filter(
    (each) => each.path === shown || (rendered.has(each.path) && stays(each)),
  )
  // Remember the pages that render now, so that only they can stay at the
  // next render.
  const changed =
    kept.length !== rendered.size ||
    kept.some((each) => !rendered.has(each.path))
  if (changed) setRendered(new Set(kept.map((each) => each.path)))
  return kept
}
