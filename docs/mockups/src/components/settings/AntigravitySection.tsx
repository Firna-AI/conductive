import { useId } from 'react'
import { TriangleAlert } from 'lucide-react'
import { classes } from '../../../../../src/ui/components/common/classes'
import { SettingSwitch } from '../../../../../src/ui/components/settings/SettingSwitch'
import { noop } from '../../../../../src/ui/noop'
import listStyles from '../../../../../src/ui/components/settings/AccountSections.module.css'
import { actionButton } from '../../entries/components/common/actions.mockup'
import {
  section,
  sectionText,
} from '../../entries/components/settings/Section.mockup'
import type { GoogleSignIn } from '../../fixtures/googleSignIns'
import { antigravityCopy as copy } from './antigravityCopy'
import styles from './AntigravitySection.module.css'

/**
 * The workspaces where the member signed in to Google, each with its org,
 * the time of the sign-in, and Sign out. Without a sign-in, a muted line
 * says how to sign in.
 */
function SignInList(props: { signIns: readonly GoogleSignIn[] }) {
  if (props.signIns.length === 0) {
    return (
      <sectionText.Component moklyInstance="antigravity-empty" muted>
        {copy.empty}
      </sectionText.Component>
    )
  }
  return (
    <ul aria-label={copy.listLabel} className={listStyles.list}>
      {props.signIns.map((signIn) => (
        <li className={listStyles.row} key={signIn.key}>
          <span className={styles.workspace}>
            <span className={styles.workspaceName}>{signIn.workspace}</span>
            <span className={styles.workspaceDetail}>
              {copy.signedIn(signIn.org, signIn.signedIn)}
            </span>
          </span>
          <actionButton.Component
            accessibilityLabel={copy.signOutLabel(signIn.workspace)}
            moklyInstance={`sign-out-${signIn.key}`}
            tone="plain"
          >
            {copy.signOut}
          </actionButton.Component>
        </li>
      ))}
    </ul>
  )
}

/**
 * The share setting of every Google sign-in of the member, in a box of its
 * own, with the hint of its value and the warning that Google's terms
 * forbid sharing a plan. The warning shows in both values, so the member
 * reads it before a change.
 */
function ShareSetting(props: { shared: boolean }) {
  const nameId = useId()
  return (
    <div className={classes(listStyles.list, styles.share)}>
      <span className={styles.spokenName} id={nameId}>
        {copy.name}
      </span>
      <SettingSwitch
        hint={props.shared ? copy.share.on : copy.share.off}
        label={copy.share.label}
        nameId={nameId}
        onChange={noop}
        value={props.shared}
      />
      <p className={styles.warning}>
        <TriangleAlert aria-hidden className={styles.warningIcon} size={13} />
        <span>{copy.share.warning}</span>
      </p>
    </div>
  )
}

/**
 * The Antigravity section of the Agents tab of the account, after the
 * logins of Claude and Codex. Antigravity has no login of the account, no
 * API key, no own endpoint, and no org login. The section lists the
 * workspaces where the member signed in to Google, each with Sign out,
 * which signs out of Google in that workspace and removes the sign-in from
 * its cloud computer. The share setting of every sign-in follows, off for
 * a new member. A muted note ends the section: a person who loses access to
 * an org loses the sign-ins in its cloud computers, and only a removal of
 * the access of Antigravity in the Google account ends a copy of one.
 */
export function AntigravitySection(props: {
  signIns: readonly GoogleSignIn[]
  shared: boolean
}) {
  return (
    <section.Component
      description={copy.description}
      moklyInstance="antigravity"
      title={copy.name}
    >
      <SignInList signIns={props.signIns} />
      <ShareSetting shared={props.shared} />
      <sectionText.Component moklyInstance="antigravity-copies" muted>
        {copy.copies}
      </sectionText.Component>
    </section.Component>
  )
}

/**
 * The row of Antigravity at the end of a list of agents, such as in the
 * Agents tab of the org settings: its name, with no state and no action,
 * and `line` under it, which says how its members sign in.
 */
export function AntigravityRow(props: { line: string }) {
  return (
    <li>
      <div className={classes(listStyles.row, listStyles.agentRow)}>
        <span className={listStyles.name}>{copy.name}</span>
      </div>
      <p className={styles.line}>{props.line}</p>
    </li>
  )
}
