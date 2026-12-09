import { ScreenLink } from '../common/ScreenLink'
import { geminiRunCopy as copy } from './geminiRunCopy'
import styles from './GeminiHintWords.module.css'

/**
 * The words of the hint under the prompt of an automation on a Gemini
 * model, while the switch "Let turns that no person typed use your Google
 * sign-in" of its owner is off (Antigravity decision 10 D). The owner reads
 * where to turn it on, with a link to the Agents tab of the account.
 * Another member reads who can turn it on. `owner` is the name of the
 * owner when another member reads it.
 */
export function GeminiHintWords(props: { owner?: string }) {
  if (props.owner !== undefined) return <>{copy.otherHint(props.owner)}</>
  return (
    <>
      {copy.ownHint}{' '}
      <ScreenLink className={styles.link} to={copy.ownHintLink.to}>
        {copy.ownHintLink.label}
      </ScreenLink>
      .
    </>
  )
}
