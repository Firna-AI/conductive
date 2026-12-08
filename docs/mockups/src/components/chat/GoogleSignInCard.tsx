import { CircleCheck, LogIn } from 'lucide-react'
import { classes } from '../../../../../src/ui/components/common/classes'
import type { GoogleSignInLinks } from '../../antigravityPaths'
import { actionButton } from '../../entries/components/common/actions.mockup'
import { notice } from '../../entries/components/common/Notice.mockup'
import { ScreenLink } from '../common/ScreenLink'
import {
  googleSignInCopy as copy,
  type GoogleSignInStep,
} from './googleSignInCopy'
import { GoogleSignInSteps } from './GoogleSignInSteps'
import styles from './GoogleSignInCard.module.css'

/**
 * The notice of a missing Google sign-in, as the notice of an agent that is
 * not connected: its title names the model, its words say what the
 * sign-in gives, and Sign in to Google starts it. While the cloud computer
 * of the workspace does not run, the words say that the action starts it.
 */
function StartNotice(props: {
  model: string
  stopped: boolean
  startTo?: string
}) {
  const button = (
    <actionButton.Component icon="log-in" moklyInstance="start-google-sign-in">
      {copy.start}
    </actionButton.Component>
  )
  return (
    <notice.Component
      action={
        props.startTo ? (
          <ScreenLink asChild to={props.startTo}>
            {button}
          </ScreenLink>
        ) : (
          button
        )
      }
      body={props.stopped ? `${copy.intro} ${copy.startsComputer}` : copy.intro}
      icon="log-in"
      moklyInstance="google-sign-in-notice"
      title={copy.title(props.model)}
    />
  )
}

/**
 * The sign-in of Antigravity over a composer, which only the member who
 * signs in sees, while the model of the next message, `model`, is a Gemini
 * model and the member has no Google sign-in. The chat history never holds
 * the address or the code. It starts as the notice of a missing login, with
 * Sign in to Google, and Send stays off. After the press, the card shows
 * each step of the sign-in in the cloud computer of the workspace, or in a
 * sign-in computer in New workspace. A done sign-in names the Google
 * account, `email`, until the next message, and Send turns on.
 */
export function GoogleSignInCard(props: {
  step: GoogleSignInStep
  model: string
  links: GoogleSignInLinks
  email: string
  cause?: string
  stopped?: boolean
}) {
  if (props.step === 'start') {
    return (
      <StartNotice
        model={props.model}
        startTo={props.links.start}
        stopped={props.stopped === true}
      />
    )
  }
  if (props.step === 'done') {
    return (
      <section aria-label={copy.doneTitle} className={styles.card}>
        <div className={styles.head}>
          <CircleCheck
            aria-hidden
            className={classes(styles.icon, styles.done)}
            size={14}
          />
          <span className={styles.title}>{copy.doneTitle}</span>
        </div>
        <div className={styles.body}>
          <p className={styles.text}>{copy.done(props.email)}</p>
        </div>
      </section>
    )
  }
  const title = copy.title(props.model)
  return (
    <section aria-label={title} className={styles.card}>
      <div className={styles.head}>
        <LogIn aria-hidden className={styles.icon} size={14} />
        <span className={styles.title}>{title}</span>
      </div>
      <div className={styles.body}>
        <GoogleSignInSteps
          cause={props.cause}
          links={props.links}
          step={props.step}
          textClassName={styles.text}
        />
      </div>
    </section>
  )
}
