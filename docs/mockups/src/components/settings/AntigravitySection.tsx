import { TriangleAlert } from 'lucide-react'
import { useId } from 'react'
import { classes } from '../../../../../src/ui/components/common/classes'
import { SettingSwitch } from '../../../../../src/ui/components/settings/SettingSwitch'
import { noop } from '../../../../../src/ui/noop'
import listStyles from '../../../../../src/ui/components/settings/AccountSections.module.css'
import formStyles from '../../../../../src/ui/components/settings/AgentConnectForm.module.css'
import type { GoogleSignInLinks } from '../../antigravityPaths'
import { actionButton } from '../../entries/components/common/actions.mockup'
import { statusText } from '../../entries/components/common/StatusText.mockup'
import {
  section,
  sectionText,
} from '../../entries/components/settings/Section.mockup'
import { googleAccountEmail } from '../../fixtures/googleSignIns'
import { GoogleSignInSteps } from '../chat/GoogleSignInSteps'
import { googleSignInCopy } from '../chat/googleSignInCopy'
import { ScreenLink } from '../common/ScreenLink'
import { antigravityCopy as copy } from './antigravityCopy'
import styles from './AntigravitySection.module.css'

/**
 * The one Google sign-in of a person outside the chat: none, each step of
 * a sign-in that runs in a sign-in computer, or signed in.
 */
export const googleAccountStates = [
  'none',
  'starting',
  'code',
  'wrong-code',
  'failed',
  'timed-out',
  'signed-in',
] as const

export type GoogleAccountState = (typeof googleAccountStates)[number]

/** The Google sign-in of a row, with where its actions lead. */
export type GoogleSignInRowData = {
  state: GoogleAccountState
  links: GoogleSignInLinks
  /** The cause of a failed sign-in, from the Worker. */
  cause?: string
}

/** The action at the end of the row, outside a sign-in that runs. */
function RowAction(props: {
  state: GoogleAccountState
  signOut: boolean
  startTo?: string
}) {
  if (props.state === 'signed-in') {
    if (!props.signOut) return null
    return (
      <actionButton.Component
        accessibilityLabel={copy.signOutLabel}
        moklyInstance="sign-out-google"
        tone="plain"
      >
        {copy.signOut}
      </actionButton.Component>
    )
  }
  if (props.state !== 'none') return null
  const start = (
    <actionButton.Component moklyInstance="start-google-sign-in">
      {googleSignInCopy.start}
    </actionButton.Component>
  )
  if (!props.startTo) return start
  return (
    <ScreenLink asChild to={props.startTo}>
      {start}
    </ScreenLink>
  )
}

/**
 * The row of the one Google sign-in of a person, in a box of logins, as
 * the row of an agent: its name, then Signed in with the Google account and
 * Sign out when `signOut` allows it, or else Sign in to Google. While a
 * sign-in runs in a sign-in computer, the row has no action, and its steps
 * open under it, where the Connect form of an agent opens. `nameId` names
 * the row, so a switch under it can start its spoken name with it.
 */
export function GoogleSignInRow(props: {
  name: string
  nameId: string
  row: GoogleSignInRowData
  signOut: boolean
}) {
  const { state, links, cause } = props.row
  const signedIn = state === 'signed-in'
  return (
    <>
      <div className={classes(listStyles.row, listStyles.agentRow)}>
        <span className={listStyles.name} id={props.nameId}>
          {props.name}
        </span>
        <span className={listStyles.detail}>
          {signedIn ? (
            <>
              <statusText.Component
                label={copy.signedIn}
                moklyInstance="google-signed-in"
                tone="success"
              />
              <span className={listStyles.kind}>{googleAccountEmail}</span>
            </>
          ) : null}
        </span>
        <RowAction
          signOut={props.signOut}
          startTo={links.start}
          state={state}
        />
      </div>
      {state === 'none' || signedIn ? null : (
        <div className={styles.form}>
          <GoogleSignInSteps
            cause={cause}
            links={links}
            step={state}
            textClassName={formStyles.text}
          />
        </div>
      )}
    </>
  )
}

/**
 * The share setting of the Google sign-in, under its row, with the hint of
 * its value and the warning that Google's terms forbid sharing a plan. The
 * warning shows in both values, so the member reads it before a change.
 */
function ShareSetting(props: { nameId: string; shared: boolean }) {
  return (
    <>
      <SettingSwitch
        hint={props.shared ? copy.share.on : copy.share.off}
        label={copy.share.label}
        nameId={props.nameId}
        onChange={noop}
        value={props.shared}
      />
      <p className={styles.warning}>
        <TriangleAlert aria-hidden className={styles.warningIcon} size={13} />
        <span>{copy.share.warning}</span>
      </p>
    </>
  )
}

/**
 * The switch of Antigravity decision 10, under the share setting: while it
 * is on, turns that no person typed, such as automation runs, agent calls,
 * and watch wakes, can run Gemini models on the Google sign-in.
 */
function TurnsSetting(props: { nameId: string; on: boolean }) {
  return (
    <SettingSwitch
      hint={props.on ? copy.turns.on : copy.turns.off}
      label={copy.turns.label}
      nameId={props.nameId}
      onChange={noop}
      value={props.on}
    />
  )
}

/**
 * The Antigravity section of the Agents tab of the account, after the
 * logins of Claude and Codex. Antigravity has no API key, no own endpoint,
 * and no org login. The member signs in to Google once, and the Worker
 * gives that sign-in to each Antigravity turn of the member in every
 * workspace. The row shows the Google account with Sign out, which removes
 * the sign-in that the Worker keeps. Under it come the share setting and
 * the switch for turns that no person typed, both off for a new sign-in.
 * Without a sign-in, Sign in to Google starts one in a sign-in computer. A
 * muted note ends the section: a person who loses access to an org loses
 * the sign-in in its cloud computers, and only a removal of the access of
 * Antigravity in the Google account ends a copy.
 */
export function AntigravitySection(props: {
  row: GoogleSignInRowData
  shared: boolean
  /** Turns that no person typed can use the Google sign-in. */
  turns: boolean
}) {
  const nameId = useId()
  return (
    <section.Component
      description={copy.description}
      moklyInstance="antigravity"
      title={copy.name}
    >
      <ul
        aria-label={copy.name}
        className={classes(listStyles.list, listStyles.agentList)}
      >
        <li>
          <GoogleSignInRow
            name={copy.account}
            nameId={nameId}
            row={props.row}
            signOut
          />
          {props.row.state === 'signed-in' ? (
            <>
              <ShareSetting nameId={nameId} shared={props.shared} />
              <TurnsSetting nameId={nameId} on={props.turns} />
            </>
          ) : null}
        </li>
      </ul>
      <sectionText.Component moklyInstance="antigravity-copies" muted>
        {copy.copies}
      </sectionText.Component>
    </section.Component>
  )
}

/**
 * The row of Antigravity at the end of the list of agents of the org
 * settings: its name, with no state and no action, and `line` under it,
 * which says how its members sign in.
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
