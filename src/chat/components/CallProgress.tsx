import { useContext } from 'react'
import type { ToolCall } from '../../shared/generated/ToolCall'
import type { ToolProgress } from '../../shared/generated/ToolProgress'
import { ProgressLine } from '../../ui/components/chat/ProgressLine'
import type { ShownProgress } from '../../ui/components/chat/shownProgress'
import { ChatClock, useNow } from '../ui/clock'

/**
 * The progress line of a call whose work goes on, such as a sub-agent, as
 * [Subagents and background commands](../../../docs/protocol/subagents-and-background-commands.md)
 * says. While the work runs, the line keeps its own tick from the clock of
 * the chat, as the time of the running turn does, so only this line draws
 * again each second. Once the work ends, the line gives its duration. A
 * call that ended before its work sent an end, such as at the end of its
 * turn, gives no duration, because the chat does not know it.
 */
export function CallProgress(props: {
  state: ToolCall['state']
  progress: ToolProgress
}) {
  const { progress } = props
  const running = props.state === 'running' && progress.endedAt === null
  const now = useNow(useContext(ChatClock), running)
  const end = running ? now : progress.endedAt
  const shown: ShownProgress = { steps: progress.steps }
  if (progress.activity !== null) shown.activity = progress.activity
  if (end !== null) shown.elapsedMs = end - progress.startedAt
  return <ProgressLine progress={shown} running={running} />
}
