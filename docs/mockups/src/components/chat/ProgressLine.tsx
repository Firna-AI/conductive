import { formatDuration } from '../../../../../src/shared/transcript/duration'
import type { ToolProgress } from '../../fixtures/toolProgress'
import styles from './ToolProgress.module.css'

/** The steps of a sub-agent, such as "14 steps": none before its first step. */
function stepsText(steps: number): string | undefined {
  if (steps === 0) return undefined
  return `${steps} ${steps === 1 ? 'step' : 'steps'}`
}

/**
 * The muted line under a call that runs a sub-agent. While the sub-agent
 * works, it gives the current step, the count of steps, and a clock, such
 * as "Reading src/app.ts · 14 steps · 12m 3s". The app moves the clock each
 * second. Once the sub-agent ends, the line keeps the count and the
 * duration, such as "14 steps · 27m 28s", and the call line gives the
 * ending, such as Failed.
 */
export function ProgressLine(props: {
  progress: ToolProgress
  /** The sub-agent still works. */
  running: boolean
}) {
  const { progress } = props
  const activity = props.running ? progress.activity : undefined
  const steps = stepsText(progress.steps)
  return (
    <span className={styles.line}>
      {activity ? (
        <>
          <span className={styles.activity}>{activity}</span>
          <span aria-hidden>·</span>
        </>
      ) : null}
      {steps ? (
        <>
          <span className={styles.fixed}>{steps}</span>
          <span aria-hidden>·</span>
        </>
      ) : null}
      <span className={styles.clock}>{formatDuration(progress.elapsedMs)}</span>
    </span>
  )
}
