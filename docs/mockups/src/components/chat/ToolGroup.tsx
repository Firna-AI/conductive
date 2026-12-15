import { Spinner } from '@firna/ui/spinner'
import { useSharedUiTheme } from '@firna/ui/theme'
import type { LucideIcon } from 'lucide-react'
import {
  ChevronRight,
  FilePen,
  FilePlus,
  FileText,
  Search,
  SquareTerminal,
  Wrench,
} from 'lucide-react'
import type { ToolCallItem, ToolKind } from '../../fixtures/conversations'
import { CallTarget } from '../../../../../src/ui/components/chat/CallTarget'
import { classes } from '../../../../../src/ui/components/common/classes'
import { leftOut as leftOutPart } from '../../entries/components/chat/LeftOut.mockup'
import { progressLine } from '../../entries/components/chat/ProgressLine.mockup'
import { plainData } from '../../defined'
import { instanceKey } from '../../instanceKey'
import {
  leftOutOfCall,
  leftOutOfRun,
} from '../../../../../src/ui/components/chat/lostCopy'
import styles from '../../../../../src/ui/components/chat/ToolGroup.module.css'
import progressStyles from '../../../../../src/ui/components/chat/ToolProgress.module.css'

const tools: Readonly<
  Record<ToolKind, { icon: LucideIcon; done: string; running: string }>
> = {
  read: { icon: FileText, done: 'Read', running: 'Reading' },
  search: { icon: Search, done: 'Searched', running: 'Searching' },
  create: { icon: FilePlus, done: 'Created', running: 'Creating' },
  edit: { icon: FilePen, done: 'Edited', running: 'Editing' },
  run: { icon: SquareTerminal, done: 'Ran', running: 'Running' },
  other: { icon: Wrench, done: 'Used', running: 'Using' },
}

/** The ending of a call that did not finish. */
const endings: Readonly<Partial<Record<ToolCallItem['status'], string>>> = {
  stopped: 'Stopped',
  failed: 'Failed',
}

/** The parts of the line of a tool call, in the row of its list. */
function CallParts(props: { call: ToolCallItem }) {
  const theme = useSharedUiTheme()
  const { call } = props
  const tool = tools[call.tool]
  const Icon = tool.icon
  const ending = endings[call.status]
  return (
    <>
      <Icon className={styles.icon} size={13} />
      <span className={styles.verb}>
        {call.status === 'running' ? tool.running : tool.done}
      </span>
      <CallTarget target={call.target} />
      {call.detail ? (
        <span className={styles.detail}>{call.detail}</span>
      ) : null}
      {call.omittedDetailBytes ? (
        <leftOutPart.Component
          moklyInstance={`left-out-${instanceKey(call.id)}`}
          text={leftOutOfCall(call.omittedDetailBytes)}
        />
      ) : null}
      {call.status === 'running' ? (
        <Spinner color={theme.colors.muted} size={12} />
      ) : null}
      {ending ? <span className={styles.ending}>{ending}</span> : null}
    </>
  )
}

/**
 * One tool call in an open list: its icon, its verb, its target, and its
 * result. A call that runs a sub-agent has the progress line of the
 * sub-agent under it.
 */
export function CallLine(props: { call: ToolCallItem }) {
  const { call } = props
  if (!call.progress) return <CallParts call={call} />
  return (
    <span className={progressStyles.call}>
      <span className={progressStyles.head}>
        <CallParts call={call} />
      </span>
      <progressLine.Component
        moklyInstance={`progress-${instanceKey(call.id)}`}
        progress={plainData(call.progress)}
        running={call.status === 'running'}
      />
    </span>
  )
}

/** A count for the line of a fold, such as "1 tool call": none for zero. */
function counted(count: number, noun: string): string[] {
  return count === 0 ? [] : [`${count} ${noun}${count === 1 ? '' : 's'}`]
}

/**
 * The line of a fold: a chevron, the count of its tool calls and of its
 * messages, such as "8 tool calls, 7 messages", the icons of the kinds of
 * its tool calls, and the total output that the runner left out of them.
 * It leaves out a zero count. While a call of the run runs, such as a
 * sub-agent, the line shows a spinner when the run is folded. A run of tool
 * calls and the work of an ended turn share it.
 */
export function FoldLine(props: {
  calls: readonly ToolCallItem[]
  messages?: number
}) {
  const theme = useSharedUiTheme()
  const { calls } = props
  const running = calls.some((call) => call.status === 'running')
  const kinds = [...new Set(calls.map((call) => call.tool))]
  const leftOut = calls.reduce(
    (total, call) => total + (call.omittedDetailBytes ?? 0),
    0,
  )
  const label = [
    ...counted(calls.length, 'tool call'),
    ...counted(props.messages ?? 0, 'message'),
  ].join(', ')
  return (
    <summary className={classes(styles.summary, leftOut > 0 && styles.wraps)}>
      <ChevronRight className={styles.chevron} size={14} />
      {label}
      {kinds.length > 0 ? (
        <span aria-hidden className={styles.kinds}>
          {kinds.map((kind) => {
            const Icon = tools[kind].icon
            return <Icon key={kind} size={13} />
          })}
        </span>
      ) : null}
      {leftOut > 0 ? (
        <leftOutPart.Component
          moklyInstance="run-left-out"
          text={leftOutOfRun(leftOut)}
        />
      ) : null}
      {running ? (
        <span className={progressStyles.runSpinner}>
          <Spinner color={theme.colors.muted} size={12} />
        </span>
      ) : null}
    </summary>
  )
}

/**
 * A run of tool calls as one line that folds them. `open` says whether the
 * run shows each call: while a turn runs, only its newest run does. When
 * the runner left out output of a call, the folded line gives the total,
 * and the call gives its own part.
 */
export function ToolGroup(props: {
  calls: readonly ToolCallItem[]
  /** The run shows its calls. */
  open: boolean
}) {
  const { calls } = props
  return (
    <details className={styles.group} open={props.open}>
      <FoldLine calls={calls} />
      <ul className={styles.calls}>
        {calls.map((call) => (
          <li className={styles.call} key={call.id}>
            <CallLine call={call} />
          </li>
        ))}
      </ul>
    </details>
  )
}
