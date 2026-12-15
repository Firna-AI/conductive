import { toolVerb } from '../../../../src/shared/transcript/tool-words'
import type { ToolCall } from '../generated/ToolCall'
import type { ToolCallState } from '../generated/ToolCallState'
import { codexTool } from './codex-events'
import { mapTool } from './tool'
import { systemClock, ToolWork, type WorkClock } from './tool-work'

/**
 * Codex runs each subagent in its own thread, and the App Server sends the
 * notifications of every thread. Only the conversation thread belongs to
 * this session. So a subagent's turn never replaces the active turn, ends
 * the session's turn, or adds an answer to the chat.
 */
export function otherThread(params: unknown, threadId: string | null): boolean {
  return (
    threadId !== null &&
    typeof params === 'object' &&
    params !== null &&
    'threadId' in params &&
    typeof params.threadId === 'string' &&
    params.threadId !== threadId
  )
}

/** The end of a subagent line, by the status of the turn of its thread. */
const TURN_ENDS: ReadonlyMap<unknown, ToolCallState> = new Map([
  ['completed', 'done'],
  ['failed', 'failed'],
  ['interrupted', 'stopped'],
])

/** The line of a call that starts a subagent, and the threads that it started. */
interface Spawn {
  tool: ToolCall
  threads: string[]
  failed: boolean
}

function isFields(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function texts(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const entries: unknown[] = value
  return entries.filter((entry): entry is string => typeof entry === 'string')
}

/** The item of an item notification, or null for another notification. */
function itemOf(
  method: string,
  params: unknown,
): Record<string, unknown> | null {
  if (method !== 'item/started' && method !== 'item/completed') return null
  return isFields(params) && isFields(params.item) ? params.item : null
}

/**
 * Reads an item that starts a subagent, or gives null. The multi-agent tools
 * of current models give a `subAgentActivity` item of the kind `started`, with
 * the thread and the task path of the subagent. The detail of the line is the
 * task name, the end of that path. The older tools give a
 * `collabAgentToolCall` item of `spawnAgent`, with its prompt as the detail.
 * Its thread comes only when the call completes.
 */
function spawnOf(item: Record<string, unknown>): Spawn | null {
  if (typeof item.id !== 'string') return null
  if (item.type === 'subAgentActivity' && item.kind === 'started') {
    const path = typeof item.agentPath === 'string' ? item.agentPath : ''
    return {
      tool: mapTool(
        item.id,
        'Agent',
        { description: path.split('/').at(-1) || null },
        'running',
      ),
      threads: texts([item.agentThreadId]),
      failed: false,
    }
  }
  if (item.type !== 'collabAgentToolCall' || item.tool !== 'spawnAgent')
    return null
  return {
    tool: mapTool(item.id, 'Agent', { description: item.prompt }, 'running'),
    threads: texts(item.receiverThreadIds),
    failed: item.status === 'failed',
  }
}

/**
 * The tool line of an item of a subagent, or null. An item that the chat
 * cannot read is no step. A throw here would close the agent process, and a
 * subagent must never end the session's turn.
 */
function stepTool(item: Record<string, unknown>): ToolCall | null {
  try {
    return codexTool(item, 'running')
  } catch {
    return null
  }
}

/**
 * The subagents that the agent of a Codex turn starts. Each call that starts
 * a subagent gets an `Agent` line, which stays running while the turn of the
 * subagent's thread runs. Its steps count the step items of that thread and
 * of the threads of nested subagents. A step item is an item that the chat
 * shows as a tool line for the main agent, or the start of a nested subagent.
 * The current step is the newest step item, with the words of its chat line,
 * such as "Running npm test". The end of the turn of the thread ends the
 * line, and a later turn of that thread runs it again. The end of the
 * session's turn ends each running line as stopped, and the subagents of
 * that turn change no line after it.
 */
export class CodexAgents {
  private readonly work: ToolWork
  /** The call of each line, by the thread of its subagent. */
  private readonly lines = new Map<string, string>()
  /** The step items of each thread of a subagent, by item ID. */
  private readonly steps = new Map<string, Set<string>>()

  constructor(send: (tool: ToolCall) => void, clock: WorkClock = systemClock) {
    this.work = new ToolWork(send, clock)
  }

  /** An item notification of the conversation thread. */
  item(method: string, params: unknown): void {
    const item = itemOf(method, params)
    const spawn = item && spawnOf(item)
    if (!spawn) return
    const call = spawn.tool.id
    this.work.start(spawn.tool, call, true)
    for (const thread of spawn.threads) {
      this.lines.set(thread, call)
      this.track(thread, call)
    }
    if (spawn.failed) this.work.end(call, 'failed')
  }

  /** A notification of another thread. Only the threads of subagents count. */
  child(method: string, params: unknown): void {
    if (!isFields(params) || typeof params.threadId !== 'string') return
    const thread = params.threadId
    const steps = this.steps.get(thread)
    if (!steps) return
    const call = this.lines.get(thread)
    if (method === 'turn/started' && call !== undefined) this.work.reopen(call)
    if (method === 'turn/completed' && call !== undefined) {
      const turn = params.turn
      const state = isFields(turn) ? TURN_ENDS.get(turn.status) : undefined
      if (state) this.work.end(call, state)
    }
    const item = itemOf(method, params)
    if (!item || typeof item.id !== 'string') return
    const spawn = spawnOf(item)
    for (const nested of spawn?.threads ?? []) this.track(nested, thread)
    const tool = spawn?.tool ?? stepTool(item)
    if (!tool || steps.has(item.id)) return
    steps.add(item.id)
    this.work.report(thread, steps.size, `${toolVerb(tool)} ${tool.target}`)
  }

  /**
   * Ends each running line as stopped, at the end of the session's turn. The
   * runner then closes the agent process, which ends the subagents.
   */
  stop(): void {
    this.work.stop()
    this.lines.clear()
    this.steps.clear()
  }

  /** Stops the timers of the progress updates. */
  close(): void {
    this.work.close()
  }

  /** Counts the step items of a thread into the line of a known work item. */
  private track(thread: string, parent: string): void {
    if (this.steps.has(thread)) return
    this.steps.set(thread, new Set())
    this.work.nest(thread, parent)
  }
}
