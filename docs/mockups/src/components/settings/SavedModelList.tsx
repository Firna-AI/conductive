import type { LoginOwner } from '../../../../../src/ui/components/settings/EndpointModels'
import { modelListCopy as copy } from './modelListCopy'
import formStyles from '../../../../../src/ui/components/settings/AgentConnectForm.module.css'
import styles from './SavedModelList.module.css'

/** Names in a sentence, such as "A", "A and B", or "A, B, and C". */
const names = new Intl.ListFormat('en', { type: 'conjunction' })

/**
 * The models that the owner saved with an own endpoint login, under the
 * kind and the host of the login, such as "Your model pickers offer
 * claude-opus-5-5 and claude-haiku-5-5." The pickers on the login offer
 * exactly these. The IDs show as code. The list is not a secret, so a
 * person who cannot change the login sees it too. On an org login, `owner`
 * is `org`, so the line names the pickers on the login.
 */
export function SavedModelList(props: {
  models: readonly string[]
  owner?: LoginOwner
}) {
  return (
    <p className={styles.line}>
      {`${copy.saved(props.owner ?? 'personal')} `}
      {names.formatToParts(props.models).map((part, index) =>
        part.type === 'element' ? (
          <code className={formStyles.code} key={index}>
            {part.value}
          </code>
        ) : (
          part.value
        ),
      )}
      .
    </p>
  )
}
