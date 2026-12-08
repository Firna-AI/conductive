import { Input } from '@firna/ui/input'
import { CircleCheck, LogIn } from 'lucide-react'
import { classes } from '../../../../../src/ui/components/common/classes'
import { useControlSizes } from '../../../../../src/ui/components/common/touch'
import { noop } from '../../../../../src/ui/noop'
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
import styles from './GoogleSignInCard.module.css'

/**
 * The link to Google's sign-in page, the field of the code from Google's
 * page, and Sign in, which leads to `signInTo` when the screen gives it.
 * After a code that Google did not accept, the field keeps that code and
 * says so under it.
 */
function CodeStep(props: { wrong: boolean; signInTo?: string }) {
  const { field } = useControlSizes()
  const signIn = (
    <actionButton.Component moklyInstance="google-sign-in" tone="primary">
      {copy.signIn}
    </actionButton.Component>
  )
  return (
    <>
      <p className={styles.text}>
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
        {props.signInTo ? (
          <ScreenLink asChild to={props.signInTo}>
            {signIn}
          </ScreenLink>
        ) : (
          signIn
        )}
      </div>
    </>
  )
}

/**
 * The sign-in card of Antigravity, over the composer of a session. It shows
 * while the model of the next message, `model`, is a Gemini model and the
 * member has no Google sign-in in the workspace. Only that member sees it,
 * and the chat history never holds the address or the code. While the
 * cloud computer gets the address of Google's sign-in page, a spinner says
 * so. Then the card links to the page, where the member signs in, and takes
 * the code from Google's page. A code that Google did not accept stays in
 * the field with the cause. A done sign-in says so until the next message.
 * `waits` adds the line of a message that waits for the sign-in.
 */
export function GoogleSignInCard(props: {
  step: GoogleSignInStep
  model: string
  waits: boolean
  signInTo?: string
}) {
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
          <p className={styles.text}>{copy.done}</p>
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
        <p className={styles.text}>{copy.intro}</p>
        {props.step === 'address' ? (
          <div role="status">
            <statusText.Component
              busy
              label={copy.preparing}
              moklyInstance="google-sign-in-preparing"
              tone="active"
            />
          </div>
        ) : (
          <CodeStep
            signInTo={props.signInTo}
            wrong={props.step === 'wrong-code'}
          />
        )}
        {props.waits ? <p className={styles.line}>{copy.waits}</p> : null}
      </div>
    </section>
  )
}
