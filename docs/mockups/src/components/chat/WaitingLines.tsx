import { WaitingLine } from '../../../../../src/ui/components/chat/WaitingLine'
import { linkText } from '../../entries/components/chat/MessageText.mockup'
import type { WaitingWatch } from '../../fixtures/waitingConversations'
import { instanceKey } from '../../instanceKey'
import type { ChatEntry } from './groupItems'

/**
 * An entry of the chat pane: an entry of the transcript, or the lines of
 * the watches of the session that wait.
 */
type PaneEntry =
  ChatEntry | { kind: 'waiting'; id: string; watches: readonly WaitingWatch[] }

/**
 * The entries of the transcript with the waiting lines below its last
 * item. While a turn of the session runs, they sit above its working line,
 * because the wake line of a watch joins that turn there. So a wake line
 * shows in the place of its waiting line. The lines are live state, not
 * history, so they never fold.
 */
export function withWaitingLines(
  entries: readonly ChatEntry[],
  watches: readonly WaitingWatch[],
): PaneEntry[] {
  if (watches.length === 0) return [...entries]
  const working = entries.findIndex(
    (entry) => entry.kind === 'item' && entry.item.kind === 'working',
  )
  const place = working < 0 ? entries.length : working
  return [
    ...entries.slice(0, place),
    { kind: 'waiting', id: 'waiting', watches },
    ...entries.slice(place),
  ]
}

/**
 * The line of each watch of the session that waits, in the order in which
 * the agent set the watches, with the chip of each watched session. Each
 * line is a row of the transcript, as the wake line that takes its place.
 */
export function WaitingLines(props: { watches: readonly WaitingWatch[] }) {
  return (
    <>
      {props.watches.map((watch) => (
        <WaitingLine
          key={watch.watchId}
          session={
            <linkText.Component
              href={watch.watchedSession.link}
              moklyInstance={`waiting-${instanceKey(watch.watchId)}`}
            />
          }
        />
      ))}
    </>
  )
}
