import {
  buildLimit,
  endedBuild,
  failedBuild,
  runningBuild,
  timedOutBuild,
  waitingBuild,
  otherUpdate,
  type Build,
  type FailedBuild,
} from '../../fixtures/computer'
import type { TerminalLine } from '../../fixtures/terminal'
import { HeadAction } from './BuildHeadAction'
import { statusText } from '../../entries/components/common/StatusText.mockup'
import { terminalView } from '../../entries/components/tools/TerminalView.mockup'
import {
  buildHistory,
  buildResult,
} from '../../entries/components/settings/BuildHistory.mockup'
import { buildOf } from './BuildHistory'
import { sectionText } from '../../entries/components/settings/Section.mockup'
import styles from '../../../../../src/ui/components/settings/BuildSection.module.css'

/**
 * The state of the cloud computer: built, building, failed, stopped at the
 * 60-minute limit of a build, or with no build yet, such as a new org
 * whose first build did not start. `waiting` is a build that waits for
 * another update of the cloud computer, such as the switch build of an
 * operator. The tab knows no state for a wait, so it shows a build that
 * runs, and the first line of its log names the wait. The history lists
 * the other update as a build that runs.
 * `ended` is a build that an operator ended for such an update, in an org
 * with no good build. The card shows it as a failed build, with its saved
 * message. `switching` is the switch build that runs after an operator
 * ended a build of the org for it. The card shows the switch build, and
 * the history lists the ended build as failed, with no message.
 */
export type BuildState =
  | 'ready'
  | 'building'
  | 'waiting'
  | 'switching'
  | 'failed'
  | 'time-limit'
  | 'ended'
  | 'none'

/**
 * A refresh that runs after a good build, such as after a push. A refresh
 * only fetches commits, so the card keeps Build computer. `requested` is a
 * refresh during which an admin selected Build computer. The build starts
 * when the refresh ends.
 */
export type RunningRefresh = 'running' | 'requested'

/** The states whose card shows the log of a build. */
type LogState = 'building' | 'waiting' | 'failed' | 'time-limit' | 'ended'

/** A build runs, as the tab shows it. A build that waits shows as one that runs. */
export function buildRuns(
  state: BuildState,
): state is 'building' | 'waiting' | 'switching' {
  return state === 'building' || state === 'waiting' || state === 'switching'
}

/** The log of a build that runs. The switch build has the log of a build. */
function runningLog(state: 'building' | 'waiting' | 'switching'): LogState {
  return state === 'switching' ? 'building' : state
}

/** The log of the build that runs or failed, in each state with a log. */
type BuildLogs = Readonly<Record<LogState, readonly TerminalLine[]>>

/**
 * The builds of an org that the card shows: the newest good build, which
 * every workspace starts from, the builds that ended, newest first, and
 * the logs. A new org has no good build until its first build succeeds.
 */
export type OrgBuilds = {
  lastGood?: Build
  history: readonly Build[]
  logs: BuildLogs
}

/** The build that failed in a state, with its saved message, or none. */
export function failedBuildOf(state: BuildState): FailedBuild | undefined {
  switch (state) {
    case 'failed':
      return failedBuild
    case 'time-limit':
      return timedOutBuild
    case 'ended':
      return endedBuild
    case 'ready':
    case 'building':
    case 'waiting':
    case 'switching':
    case 'none':
      return undefined
  }
}

function Log(props: { lines: readonly TerminalLine[]; live: boolean }) {
  return (
    <div className={styles.log}>
      <terminalView.Component
        cursor={props.live}
        extraKeys={false}
        lines={props.lines}
        moklyInstance="build-log"
      />
    </div>
  )
}

function Head(props: {
  state: BuildState
  builds: OrgBuilds
  refresh?: RunningRefresh
}) {
  if (props.state === 'ready' && props.refresh) {
    return (
      <statusText.Component
        busy
        label={`Refreshing · ${runningBuild.elapsed}`}
        moklyInstance="build-state"
        tone="active"
      />
    )
  }
  if (buildRuns(props.state)) {
    const { elapsed } = props.state === 'waiting' ? waitingBuild : runningBuild
    return (
      <statusText.Component
        busy
        label={`Building · ${elapsed}`}
        moklyInstance="build-state"
        tone="active"
      />
    )
  }
  const build = failedBuildOf(props.state) ?? props.builds.lastGood
  if (props.state === 'none' || build === undefined) {
    return <span className={styles.label}>No build yet</span>
  }
  return (
    <>
      <span className={styles.label}>Last build</span>
      <span className={styles.when}>{build.when}</span>
      <buildResult.Component
        build={buildOf(build)}
        id="last"
        moklyInstance="last-build"
      />
    </>
  )
}

/**
 * The note under the log of a build that runs: the build that workspaces
 * start from until it finishes, and the time limit of each build.
 */
function buildingNote(lastGood: Build | undefined): string {
  const from = lastGood
    ? `Workspaces start from the build of ${lastGood.when} until this one finishes.`
    : 'Workspaces start from this build when it finishes.'
  return `${from} ${buildLimit}`
}

/** The note of a refresh during which an admin selected Build computer. */
function RequestedNote() {
  return (
    <sectionText.Component moklyInstance="requested-build-note">
      A build starts when this refresh ends.
    </sectionText.Component>
  )
}

/**
 * The log and the notes of a build that runs or failed. A build that runs
 * names its time limit. A failed build shows the message that the app
 * saved for it, such as the 60-minute limit, above the end of its log, and
 * the good build that workspaces still start from, if there is one.
 */
function Body(props: {
  state: BuildState
  builds: OrgBuilds
  refresh?: RunningRefresh
}) {
  const { state, builds } = props
  const requested = props.refresh === 'requested' ? <RequestedNote /> : null
  if (state === 'ready') {
    return requested ? <div className={styles.body}>{requested}</div> : null
  }
  if (state === 'none') {
    return (
      <div className={styles.body}>
        <sectionText.Component moklyInstance="first-build-note" muted>
          Workspaces start from the first build.
        </sectionText.Component>
      </div>
    )
  }
  if (buildRuns(state)) {
    return (
      <div className={styles.body}>
        <Log lines={builds.logs[runningLog(state)]} live />
        <sectionText.Component moklyInstance="building-note" muted>
          {buildingNote(builds.lastGood)}
        </sectionText.Component>
      </div>
    )
  }
  const failed = failedBuildOf(state)
  if (!failed) return null
  const log: LogState =
    state === 'time-limit' || state === 'ended' ? state : 'failed'
  return (
    <div className={styles.body}>
      <sectionText.Component moklyInstance="build-error">
        {failed.error}
      </sectionText.Component>
      <Log lines={builds.logs[log]} live={false} />
      {requested}
      {builds.lastGood ? (
        <sectionText.Component moklyInstance="last-good-note" muted>
          {`Workspaces still start from the build of ${builds.lastGood.when}.`}
        </sectionText.Component>
      ) : null}
    </div>
  )
}

/**
 * The builds of the org's cloud computer: the last build with its result,
 * Build computer, the log of a build that runs or failed, and the history.
 * A failed build leaves the last good build in use. An org with no build
 * shows Build computer first. `readOnly` drops the actions, for a member
 * who is not an admin (decision 57).
 */
export function BuildSection(props: {
  state: BuildState
  builds: OrgBuilds
  readOnly?: boolean
  /**
   * A saved change of the install script or of the repositories waits for
   * a build, so the history stays closed.
   */
  changeWaits?: boolean
  /**
   * A refresh that runs. After a good build, in the state `ready`, the head
   * shows it. After a failed build, only the note of a request shows.
   */
  refresh?: RunningRefresh
}) {
  const { state, builds } = props
  const history =
    state === 'waiting'
      ? [otherUpdate, ...builds.history]
      : state === 'switching'
        ? [endedBuild, ...builds.history]
        : builds.history
  return (
    <section aria-label="Builds" className={styles.card}>
      <div className={styles.head}>
        <Head builds={builds} refresh={props.refresh} state={state} />
        <span className={styles.spacer} />
        <HeadAction readOnly={props.readOnly ?? false} state={state} />
      </div>
      <Body builds={builds} refresh={props.refresh} state={state} />
      {state === 'none' ? null : (
        <buildHistory.Component
          builds={history.map(buildOf)}
          moklyInstance="history"
          open={state === 'ready' && props.changeWaits !== true}
        />
      )}
    </section>
  )
}
