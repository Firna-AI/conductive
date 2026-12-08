import { onTestFinished, vi } from 'vitest'

import { createCodexFactory } from '../src/providers/codex'
import { FakeAppServers } from './app-server'
import { providerFixture } from './fixture'

/** The time of the fake clock when a test starts to send subagent items. */
export const AGENT_CLOCK_START = 1_000

/** The conversation thread of the session, as the fake App Server names it. */
export const CONVERSATION = 'codex-conversation'

/** The line of the `Agent` call of a subagent with the task name "helper". */
export const agentLine = {
  id: 'spawn',
  kind: 'other',
  target: 'Agent',
  detail: 'helper',
  omittedDetailBytes: 0,
}

/** The progress of that line, which starts at AGENT_CLOCK_START. */
export function agentProgress(
  steps: number,
  activity: string | null,
  endedAt: number | null = null,
) {
  return { steps, activity, startedAt: AGENT_CLOCK_START, endedAt }
}

/** A command item of a thread, such as `npm test`. */
export function command(id: string, text: string) {
  return { id, type: 'commandExecution', command: text, status: 'inProgress' }
}

/** A thread item. Each has an ID and a type. */
type Item = { id: string; type: string } & Record<string, unknown>

/**
 * A Codex agent in its first turn. From here, fake timers and a fake clock
 * run from AGENT_CLOCK_START. The test calls `vi.useRealTimers()` in
 * `afterEach`.
 */
export async function codexAgents() {
  const h = await providerFixture('codex')
  const servers = new FakeAppServers()
  const provider = await createCodexFactory(servers.start)(h.options)
  onTestFinished(() => provider.close())
  await provider.send(h.command)
  const server = servers.latest
  server.notify('turn/started', {
    threadId: CONVERSATION,
    turn: { id: 'codex-turn-1', status: 'inProgress' },
  })
  vi.useFakeTimers({
    now: AGENT_CLOCK_START,
    toFake: ['setTimeout', 'clearTimeout', 'Date'],
  })
  const item = (method: string, threadId: string, value: Item) =>
    server.notify(method, { threadId, turnId: `${threadId}-turn`, item: value })
  return {
    ...h,
    server,
    provider,
    item,
    /**
     * The current multi-agent tools of Codex start a subagent with a
     * `subAgentActivity` item in the thread of the agent that starts it.
     */
    spawn: (
      threadId: string,
      parent = CONVERSATION,
      id = 'spawn',
      path = '/root/helper',
    ) => {
      const activity = {
        id,
        type: 'subAgentActivity',
        kind: 'started',
        agentThreadId: threadId,
        agentPath: path,
        model: 'test-model',
        reasoningEffort: 'high',
      }
      item('item/started', parent, activity)
      item('item/completed', parent, activity)
    },
    /** An item of a thread that starts and then completes. */
    step: (threadId: string, value: Item) => {
      item('item/started', threadId, value)
      item('item/completed', threadId, { ...value, status: 'completed' })
    },
    turnStarted: (threadId: string) =>
      server.notify('turn/started', {
        threadId,
        turn: { id: `${threadId}-turn`, status: 'inProgress' },
      }),
    turnEnded: (threadId: string, status = 'completed') =>
      server.notify('turn/completed', {
        threadId,
        turn: { id: `${threadId}-turn`, status },
      }),
    tools: () =>
      h.events.flatMap((event) => (event.type === 'tool' ? [event.tool] : [])),
  }
}
