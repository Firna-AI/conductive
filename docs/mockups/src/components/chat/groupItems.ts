import type { ChatItem, ToolCallItem } from '../../fixtures/conversations'
import { isLateRequest } from './requests'

/**
 * The work of a turn: its agent messages and its tool calls, with the Mac
 * command cards, the cards of runs with secrets, and the lost lines among
 * them. A late request is not work, so it stays at its place. The note of
 * a capability change is not work either, also in a turn.
 */
export type WorkItem = Extract<
  ChatItem,
  { kind: 'agent' | 'tool' | 'mac-command' | 'secret-run' | 'lost' }
>

/** An item that the chat draws on its own: a tool call joins a run instead. */
export type SingleItem = Exclude<ChatItem, { kind: 'tool' }>

/**
 * A chat item, a run of tool calls that the chat shows as one group, or a
 * run of the work of an ended turn that folds into one line. `open` says
 * whether a run shows its calls, as `groupItems` decides.
 */
export type ChatEntry =
  | { kind: 'item'; item: SingleItem }
  | { kind: 'tools'; id: string; calls: ToolCallItem[]; open: boolean }
  | { kind: 'work'; id: string; steps: WorkItem[] }

/**
 * An item that starts a turn, or joins the running turn as a new part when
 * it has `during`: a message of a member, the line of a wake, or the line
 * of a wake-up at its time.
 */
type TurnInput =
  | Extract<ChatItem, { kind: 'user' | 'wake' }>
  | Extract<ChatItem, { kind: 'wake-up'; state: 'fired' }>

function isTurnInput(item: ChatItem): item is TurnInput {
  if (item.kind === 'wake-up') return item.state === 'fired'
  return item.kind === 'user' || item.kind === 'wake'
}

/** Whether an item ends its turn: the turn finished, stopped, or failed. */
function isEnd(item: ChatItem): boolean {
  switch (item.kind) {
    case 'turn-end':
    case 'stopped':
    case 'error':
      return true
    case 'lost':
      return item.what === 'turn-end' || item.what === 'turn-error'
    default:
      return false
  }
}

/**
 * Whether an item is work of the turn that holds it. The lost line of a
 * turn that never started belongs to no turn, so it ends a run of work.
 */
function isWork(item: ChatItem): item is WorkItem {
  switch (item.kind) {
    case 'agent':
    case 'tool':
    case 'mac-command':
      return true
    case 'secret-run':
      return !isLateRequest(item)
    case 'lost':
      return !isEnd(item) && item.reason !== 'turn_not_active'
    default:
      return false
  }
}

/**
 * The parts of each ended turn. The mockup items have no turn IDs, so the
 * items after a member message, up to an end, form one turn. The line of
 * a late Allow starts a turn too. A message sent during the turn joins it
 * and starts a new part. The line of a wake or of a wake-up starts a turn,
 * or joins the running turn as a message does. A linked line starts no
 * turn, and neither does the line of a wake-up that ended with no turn. A
 * turn without an end, such as a running one, does not fold.
 */
function endedParts(items: readonly ChatItem[]): ChatItem[][] {
  const ended: ChatItem[][] = []
  let parts: ChatItem[][] = []
  for (const item of items) {
    if (isTurnInput(item)) {
      parts = item.during && parts.length > 0 ? [...parts, []] : [[]]
    } else if (item.kind === 'late-answer') {
      parts = [[]]
    } else if (item.kind === 'linked') {
      parts = []
    } else {
      parts.at(-1)?.push(item)
      if (parts.length > 0 && isEnd(item)) {
        ended.push(...parts)
        parts = []
      }
    }
  }
  return ended
}

/**
 * The runs of work before the answer of a part, which fold. The answer is
 * the last agent message of the part, with the agent messages right before
 * it. The work after the answer stays in view. A part without an agent
 * message has no answer, so nothing in it folds. A run folds only when it
 * holds a tool call or a message.
 */
function foldedRuns(part: readonly ChatItem[]): WorkItem[][] {
  let answer = part.findLastIndex((item) => item.kind === 'agent')
  while (answer > 0 && part[answer - 1].kind === 'agent') answer -= 1
  const runs: WorkItem[][] = [[]]
  for (const item of part.slice(0, Math.max(answer, 0))) {
    if (isWork(item)) runs.at(-1)?.push(item)
    else runs.push([])
  }
  return runs.filter((run) =>
    run.some((item) => item.kind === 'tool' || item.kind === 'agent'),
  )
}

/**
 * The IDs of the items of the running turn: the items after the member
 * message, the late Allow, the wake, or the wake-up that started it, up to
 * the working line. A message, a wake, or a wake-up during the turn joins
 * it. No turn runs when the chat has no working line.
 */
function runningItems(items: readonly ChatItem[]): Set<string> {
  const working = items.findIndex((item) => item.kind === 'working')
  if (working < 0) return new Set()
  const start = items.findLastIndex(
    (item, index) =>
      index < working &&
      ((isTurnInput(item) && !item.during) ||
        item.kind === 'late-answer' ||
        isEnd(item)),
  )
  return new Set(items.slice(start + 1, working).map((item) => item.id))
}

/**
 * Groups the items of a chat into the entries that it draws. When a turn
 * ends, the work before the answer of each part folds into one entry.
 * Each other run of consecutive tool calls is one group. While a turn runs,
 * only its newest run shows its calls, also after a message that follows
 * it. Each other run shows them while one of its calls is not done.
 */
export function groupItems(items: readonly ChatItem[]): ChatEntry[] {
  const runs = endedParts(items).flatMap(foldedRuns)
  const runOf = new Map(runs.map((run) => [run[0].id, run] as const))
  const folded = new Set(runs.flat().map((item) => item.id))
  const entries: ChatEntry[] = []
  for (const item of items) {
    const run = runOf.get(item.id)
    if (run) entries.push({ kind: 'work', id: `work-${item.id}`, steps: run })
    if (folded.has(item.id)) continue
    const last = entries.at(-1)
    if (item.kind !== 'tool') {
      entries.push({ kind: 'item', item })
      continue
    }
    const tools: Extract<ChatEntry, { kind: 'tools' }> =
      last?.kind === 'tools'
        ? last
        : { kind: 'tools', id: item.id, calls: [], open: false }
    if (tools !== last) entries.push(tools)
    tools.calls.push(item)
  }
  const running = runningItems(items)
  const newest = entries.findLast(
    (entry) => entry.kind === 'tools' && running.has(entry.id),
  )
  for (const entry of entries) {
    if (entry.kind !== 'tools') continue
    entry.open = running.has(entry.id)
      ? entry === newest
      : entry.calls.some((call) => call.status !== 'done')
  }
  return entries
}
