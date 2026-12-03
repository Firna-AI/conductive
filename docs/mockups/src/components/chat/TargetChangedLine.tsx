import type { ReactNode } from 'react'
import { ArrowUpRight, GitPullRequestArrow } from 'lucide-react'
import { classes } from '../../../../../src/ui/components/common/classes'
import branchStyles from '../../../../../src/ui/components/chat/ContinuedLine.module.css'
import lineStyles from '../../../../../src/ui/components/chat/StopLine.module.css'
import {
  targetCallNote,
  targetGitHubNote,
} from '../../../../../src/ui/components/chat/targetChangedCopy'
import styles from './TargetChangedLine.module.css'

/**
 * What gave the workspace its new target branch. A call of an agent names
 * `who`, the member who sent the message, "You" for that member, and
 * `session`, the chip of the session of the agent. A new base of the open
 * pull request on GitHub names the number of the pull request, and `href`,
 * its address, when the link opens it.
 */
export type TargetNoteSource =
  | { kind: 'call'; who: string; session: ReactNode }
  | { kind: 'github'; number: number; href?: string }

/** The number of the pull request, as a link that opens it on GitHub. */
function PullRequestLink(props: { number: number; href?: string }) {
  return (
    <a
      className={styles.pullRequest}
      href={props.href}
      rel="noreferrer"
      target="_blank"
      title={targetGitHubNote.open(props.number)}
    >
      {targetGitHubNote.pullRequest(props.number)}
      <ArrowUpRight aria-hidden className={styles.arrow} size={12} />
    </a>
  )
}

/**
 * The note of a new target branch in a session, at the place where the
 * target changed: the icon of a pull request, then the words, with the new
 * target in the font of the branch of the pull request bar. A call ends
 * with the chip of the session of the agent, as the line of a wake does. A
 * change on GitHub ends with the link to the pull request. The chat centres
 * the line, as its other event lines. A narrow chat wraps it into balanced
 * lines, a long branch name breaks, and the chip and the link move to the
 * next line whole. It takes no fixtures, so the app can use it too.
 */
export function TargetChangedLine(props: {
  target: string
  source: TargetNoteSource
}) {
  const { source } = props
  const target = (
    <span className={classes(branchStyles.branch, styles.target)}>
      {props.target}
    </span>
  )
  const words =
    source.kind === 'call' ? targetCallNote(source.who) : targetGitHubNote
  return (
    <p className={lineStyles.line}>
      <GitPullRequestArrow aria-hidden className={lineStyles.icon} size={13} />
      <span>
        {words.before}
        {target}
        {words.between}
        {source.kind === 'call' ? (
          source.session
        ) : (
          <PullRequestLink href={source.href} number={source.number} />
        )}
      </span>
    </p>
  )
}
