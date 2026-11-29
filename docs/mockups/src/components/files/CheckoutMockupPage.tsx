import { checkoutMockup } from '../../fixtures/checkoutMockup'
import { classes } from '../../../../../src/ui/components/common/classes'
import styles from './CheckoutMockupPage.module.css'

/** A labelled field of the form, with its value. */
function Field(props: { label: string; value?: string; focused?: boolean }) {
  return (
    <>
      <span className={styles.label}>{props.label}</span>
      <span className={classes(styles.field, props.focused && styles.focused)}>
        {props.value}
      </span>
    </>
  )
}

/**
 * The mockup of the checkout of the repository, as a browser draws the
 * file of the branch: the address field with the typed query, and the list
 * of suggestions under it, with the first one current. The file is a web
 * page, so the mockup draws it, as for the report of the context folder.
 */
export function CheckoutMockupPage() {
  const { name, address, postcode } = checkoutMockup
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{checkoutMockup.title}</h1>
      <p className={styles.step}>{checkoutMockup.step}</p>
      <div className={styles.card}>
        <Field label={name.label} value={name.value} />
        <Field focused label={address.label} value={address.value} />
        <ul className={styles.suggestions}>
          {checkoutMockup.suggestions.map((suggestion, index) => (
            <li
              className={classes(
                styles.suggestion,
                index === 0 && styles.current,
              )}
              key={suggestion}
            >
              {suggestion}
            </li>
          ))}
        </ul>
        <Field label={postcode.label} />
        <span className={styles.button}>{checkoutMockup.button}</span>
      </div>
    </div>
  )
}
