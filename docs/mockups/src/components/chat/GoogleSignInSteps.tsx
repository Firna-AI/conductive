import type { ReactElement, ReactNode } from 'react'
import { Input } from '@firna/ui/input'
import { CircleAlert, TimerOff, type LucideIcon } from 'lucide-react'
import { classes } from '../../../../../src/ui/components/common/classes'
import { useControlSizes } from '../../../../../src/ui/components/common/touch'
import { noop } from '../../../../../src/ui/noop'
import type { GoogleSignInLinks } from '../../antigravityPaths'
import { actionButton } from '../../entries/components/common/actions.mockup'
import { externalLink } from '../../entries/components/common/ExternalLink.mockup'
import { statusText } from '../../entries/components/common/StatusText.mockup'
import {
  googleSignInAddress,
  pastedGoogleCode,
} from '../../fixtures/googleSignIns'
import { ScreenLink } from '../common/ScreenLink'
import {
  googleSignInCopy as copy,
  type GoogleSignInStep,
} from './googleSignInCopy'
import styles from './GoogleSignInSteps.module.css'

/**
 * The steps of a sign-in that runs: every step after Sign in to Google and
 * before the end of a done sign-in.
 */
export type GoogleSignInProgress = Exclude<GoogleSignInStep, 'start' | 'done'>

/** A button that leads to `to` when the screen gives it. */
function Linked(props: { to?: string; children: ReactElement }) {
  if (!props.to) return props.children
  return (
    <ScreenLink asChild to={props.to}>
      {props.children}
    </ScreenLink>
  )
}

/** Cancel, when a sign-in computer can end, then the action of the step. */
function Actions(props: { cancel?: string; children?: ReactNode }) {
  if (!props.cancel && !props.children) return null
  return (
    <div className={styles.actions}>
      {props.cancel ? (
        <Linked to={props.cancel}>
          <actionButton.Component moklyInstance="cancel-google-sign-in">
            {copy.cancel}
          </actionButton.Component>
        </Linked>
      ) : null}
      {props.children}
    </div>
  )
}

/** A wait with its spinner, and a hint under it when the wait is long. */
function Wait(props: { label: string; hint?: string; textClassName: string }) {
  return (
    <>
      <div role="status">
        <statusText.Component
          busy
          label={props.label}
          moklyInstance="google-sign-in-wait"
          tone="active"
        />
      </div>
      {props.hint ? (
        <p className={classes(props.textClassName, styles.hint)}>
          {props.hint}
        </p>
      ) : null}
    </>
  )
}

/**
 * The link to Google's sign-in page, then the field of the code from
 * Google's page, and Sign in. After a code that Google did not accept, the
 * field keeps that code and says so under it.
 */
function CodeStep(props: {
  wrong: boolean
  signInTo?: string
  textClassName: string
}) {
  const { field } = useControlSizes()
  return (
    <>
      <p className={props.textClassName}>
        {copy.steps.before}{' '}
        <externalLink.Component
          href={googleSignInAddress}
          moklyInstance="google-sign-in-page"
        >
          {copy.steps.link}
        </externalLink.Component>
        {copy.steps.after}
      </p>
      <div className={styles.code}>
        <div className={styles.field}>
          <Input
            accessibilityLabel={copy.codeLabel}
            autoComplete="off"
            error={props.wrong ? copy.wrongCode : undefined}
            onChangeText={noop}
            placeholder={copy.codePlaceholder}
            size={field}
            value={props.wrong ? pastedGoogleCode : ''}
          />
        </div>
        <Linked to={props.signInTo}>
          <actionButton.Component moklyInstance="google-sign-in" tone="primary">
            {copy.signIn}
          </actionButton.Component>
        </Linked>
      </div>
    </>
  )
}

/**
 * A sign-in that did not end with a sign-in, with an icon on the first
 * line: a failure in the rose colour, as an alert, or an expired link.
 */
function Problem(props: { icon: LucideIcon; text: string; failed: boolean }) {
  const Icon = props.icon
  return (
    <p
      className={classes(styles.problem, props.failed && styles.failed)}
      role={props.failed ? 'alert' : undefined}
    >
      <Icon aria-hidden className={styles.icon} size={14} />
      <span>{props.text}</span>
    </p>
  )
}

/**
 * The body of a Google sign-in that runs, by step, in the sign-in card over
 * a composer and in the form under the row of the Google sign-in. The cloud
 * computer of a workspace gets the address of Google's sign-in page, and a
 * sign-in computer starts first, which can take about a minute. Then the
 * body links to Google's page and takes the code from it. A failure gives
 * its `cause`, and an expired link its time, each with Try again. Cancel
 * shows when the screen gives its link, because only a sign-in computer
 * offers it. `textClassName` gives the paragraphs the text of their place.
 */
export function GoogleSignInSteps(props: {
  step: GoogleSignInProgress
  links: GoogleSignInLinks
  cause?: string
  textClassName: string
}) {
  const { links, textClassName } = props
  const retry = (
    <Linked to={links.retry}>
      <actionButton.Component
        icon="rotate-cw"
        moklyInstance="retry-google-sign-in"
        tone="primary"
      >
        {copy.tryAgain}
      </actionButton.Component>
    </Linked>
  )
  let body: ReactNode
  let action: ReactNode
  switch (props.step) {
    case 'address':
      body = <Wait label={copy.preparing} textClassName={textClassName} />
      break
    case 'starting':
      body = (
        <Wait
          hint={copy.startingHint}
          label={copy.starting}
          textClassName={textClassName}
        />
      )
      break
    case 'code':
    case 'wrong-code':
      body = (
        <CodeStep
          signInTo={links.code}
          textClassName={textClassName}
          wrong={props.step === 'wrong-code'}
        />
      )
      break
    case 'failed':
      body = (
        <Problem failed icon={CircleAlert} text={props.cause ?? copy.failed} />
      )
      action = retry
      break
    case 'timed-out':
      body = <Problem failed={false} icon={TimerOff} text={copy.timedOut} />
      action = retry
      break
  }
  return (
    <div className={styles.steps}>
      {body}
      <Actions cancel={links.cancel}>{action}</Actions>
    </div>
  )
}
