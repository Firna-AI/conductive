import { ScreenLink } from '../common/ScreenLink'
import { geminiRunCopy as copy, type GeminiBlock } from './geminiRunCopy'
import styles from './GeminiHintWords.module.css'

/**
 * The words of the hint under the prompt of an automation on a Gemini
 * model, while its runs cannot start (Antigravity decision 10 D): its owner
 * has no Google sign-in, or the switch "Let turns that no person typed use
 * your Google sign-in" of its owner is off. The owner reads what to do,
 * with a link to the Agents tab of the account. Another member reads who
 * can do it. `owner` is the name of the owner when another member reads it.
 */
export function GeminiHintWords(props: { block: GeminiBlock; owner?: string }) {
  if (props.owner !== undefined) {
    return <>{copy.otherHint[props.block](props.owner)}</>
  }
  const link = copy.ownHintLink[props.block]
  return (
    <>
      {copy.ownHint[props.block]}{' '}
      <ScreenLink className={styles.link} to={link.to}>
        {link.label}
      </ScreenLink>
      .
    </>
  )
}
