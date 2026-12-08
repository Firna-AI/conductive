import { onTestFinished, vi } from 'vitest'

import { string } from '../src/parse'
import { createClaudeFactory } from '../src/providers/claude'
import { FakeClaudeQuery } from './claude-query'
import { providerFixture } from './fixture'
import { fakeClaudeProfile } from './profile'

/** The time of the fake clock when a test starts to send task messages. */
export const TASK_CLOCK_START = 1_000

/** The steps of a `task_progress` message, as the program counts them. */
export function usage(steps: number) {
  return { total_tokens: 100 * steps, tool_uses: steps, duration_ms: 1_000 }
}

/** The fields of a `task_notification` message for the end of a task. */
export function notification(taskId: string, status: string) {
  return {
    task_id: taskId,
    status,
    output_file: `/tmp/tasks/${taskId}.output`,
    summary: 'Ended',
  }
}

/** The line of an `Agent` call with the description "Find tests". */
export const agentLine = {
  id: 'agent',
  kind: 'other',
  target: 'Agent',
  detail: 'Find tests',
  omittedDetailBytes: 0,
}

/** The input of that `Agent` call. */
export const agentInput = {
  description: 'Find tests',
  prompt: 'Find the tests.',
}

/**
 * A Claude agent after its first message. From here, fake timers and a fake
 * clock run from TASK_CLOCK_START. The test calls `vi.useRealTimers()` in
 * `afterEach`.
 */
export async function claudeTasks() {
  const h = await providerFixture()
  const sdk = new FakeClaudeQuery()
  const provider = await createClaudeFactory(
    sdk.open,
    () => '/pinned/claude',
    fakeClaudeProfile,
  )(h.options)
  onTestFinished(() => provider.close())
  await provider.send(h.command)
  const uuid = string((await sdk.nextUser()).uuid)
  vi.useFakeTimers({
    now: TASK_CLOCK_START,
    toFake: ['setTimeout', 'clearTimeout', 'Date'],
  })
  return {
    ...h,
    sdk,
    provider,
    /** A tool call of the main agent, in a whole assistant message. */
    call: (id: string, name: string, input: object) =>
      sdk.raw({
        type: 'assistant',
        message: {
          id: `message-${id}`,
          content: [{ type: 'tool_use', id, name, input }],
        },
      }),
    /** The result of a tool call of the main agent. */
    returned: (id: string, isError = false) =>
      sdk.raw({
        type: 'user',
        message: {
          content: [
            { type: 'tool_result', tool_use_id: id, is_error: isError },
          ],
        },
      }),
    /** A task message of the program, such as `task_started`. */
    task: (subtype: string, fields: object) =>
      sdk.raw({ type: 'system', subtype, ...fields }),
    /** The end of the reply of the main agent to the member message. */
    replied: () =>
      sdk.raw({
        type: 'result',
        subtype: 'success',
        is_error: false,
        user_message_uuid: uuid,
      }),
    tools: () =>
      h.events.flatMap((event) => (event.type === 'tool' ? [event.tool] : [])),
  }
}
