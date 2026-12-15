import { Fragment } from 'react'
import { formatDuration } from '../../../shared/transcript/duration'
import type { ShownProgress } from './shownProgress'
import styles from './ToolProgress.module.css'

/** One part of the line, with the style of its place. */
type Part = { key: string; text: string; className: string }

/** The steps of a sub-agent, such as "14 steps": none before its first step. */
function stepsText(steps: number): string | undefined {
  if (steps === 0) return undefined
  return `${steps} ${steps === 1 ? 'step' : 'steps'}`
}

/** The parts that the line shows, in order, with no empty part. */
function partsOf(progress: ShownProgress, running: boolean): Part[] {
  const parts: Part[] = []
  if (running && progress.activity) {
    parts.push({
      key: 'activity',
      text: progress.activity,
      className: styles.activity,
    })
  }
  const steps = stepsText(progress.steps)
  if (steps) parts.push({ key: 'steps', text: steps, className: styles.fixed })
  if (progress.elapsedMs !== undefined) {
    parts.push({
      key: 'clock',
      text: formatDuration(progress.elapsedMs),
      className: styles.clock,
    })
  }
  return parts
}

/**
 * The muted line under a call that runs a sub-agent. While the sub-agent
 * works, it gives the current step, the count of steps, and a clock, such
 * as "Reading src/app.ts · 14 steps · 12m 3s". The app moves the clock each
 * second. Once the sub-agent ends, the line keeps the count and the
 * duration, such as "14 steps · 27m 28s", and the call line gives the
 * ending, such as Failed. A line with nothing to show draws nothing.
 */
export function ProgressLine(props: {
  progress: ShownProgress
  /** The sub-agent still works. */
  running: boolean
}) {
  const parts = partsOf(props.progress, props.running)
  if (parts.length === 0) return null
  return (
    <span className={styles.line}>
      {parts.map((part, index) => (
        <Fragment key={part.key}>
          {index > 0 ? <span aria-hidden>·</span> : null}
          <span className={part.className}>{part.text}</span>
        </Fragment>
      ))}
    </span>
  )
}
