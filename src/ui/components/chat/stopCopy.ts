/**
 * The words of the line of a stopped turn, for the chat and for the copy of
 * a transcript. The line names who stopped the turn: a member who pressed
 * Stop, no one, or the session whose agent stopped it with a workspace tool.
 * The line can also name the pending wake-ups that the Stop cancelled. The
 * app and the mockups take them from here.
 */

/** A stop with no Stop request, such as when the cloud computer stops. */
export const stoppedUnnamed = 'The agent stopped'

/**
 * The line of a Stop that a member pressed. `who` is "You" for that member
 * and the name of that member for the others, as "Priya stopped the agent".
 */
export function memberStopped(who: string): string {
  return `${who} stopped the agent`
}

/**
 * The words before the session of an agent that stopped the turn with a
 * workspace tool. The chat shows the chip of that session after them, and
 * the copy of a transcript shows the session link.
 */
export const stoppedFrom = 'Stopped from'

/**
 * The note of a Stop that cancelled the pending wake-ups that the stopped
 * turn set, such as "2 wake-ups cancelled". It is the first note after who
 * stopped the turn: "You stopped the agent · 2 wake-ups cancelled". The
 * wake-ups of earlier turns stay pending, so it counts only the ones that
 * the Stop ended.
 */
export function wakeUpsCancelled(count: number): string {
  return `${count} ${count === 1 ? 'wake-up' : 'wake-ups'} cancelled`
}
