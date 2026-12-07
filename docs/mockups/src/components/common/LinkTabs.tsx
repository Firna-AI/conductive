import { Spinner } from '@firna/ui/spinner'
import tabScroll from '../../../../../src/ui/components/workspace/TabScroll.module.css'
import { ScreenLink } from './ScreenLink'
import { classes } from '../../../../../src/ui/components/common/classes'
import { formatCount } from '../../../../../src/ui/components/common/counts'
import styles from '../../../../../src/ui/components/common/LinkTabs.module.css'

export type LinkTab = {
  label: string
  /** The screen of the tab. A tab whose screen the mockups lack has none. */
  to?: string
  /**
   * A count after the label, such as the number of changed files. It shows
   * with thousands separators, such as 2,243.
   */
  count?: number
  /**
   * The spoken name of a small spinner after the label and the count,
   * while a newer copy of what the tab shows can come, such as "Checking
   * for newer changes". A tab without it shows no spinner.
   */
  spinner?: string
  /**
   * The tooltip of a tab whose label is cut, which is also its spoken name,
   * such as the full name of the server of a preview.
   */
  title?: string
  selected: boolean
}

/**
 * A row of tabs. Each tab is a link to the screen that shows it, and can
 * end with a count and a spinner. `wrap`
 * puts the tabs in three columns on as many lines as they need, so that
 * every tab shows. `flow` keeps the tabs on one line while they fit, and
 * moves the rest to a second line. `fadeEnd` marks a row that clips tabs at
 * its end with the fade of the centre tab row. A view runs no script, so
 * the screen says when its row clips.
 */
export function LinkTabs(props: {
  label: string
  tabs: readonly LinkTab[]
  wrap?: boolean
  flow?: boolean
  fadeEnd?: boolean
}) {
  return (
    <nav
      aria-label={props.label}
      className={classes(
        styles.tabs,
        props.wrap && styles.wrap,
        props.flow && styles.flow,
        props.fadeEnd && tabScroll.fadeEnd,
      )}
    >
      {props.tabs.map((tab) => {
        const className = tab.selected
          ? `${styles.tab} ${styles.selected}`
          : styles.tab
        const content = (
          <>
            {tab.label}
            {tab.count === undefined ? null : (
              <span className={styles.count}>{formatCount(tab.count)}</span>
            )}
            {tab.spinner === undefined ? null : (
              <Spinner
                accessibilityLabel={tab.spinner}
                color="var(--ui-muted)"
                size={11}
              />
            )}
          </>
        )
        return tab.to ? (
          <ScreenLink
            aria-current={tab.selected ? 'page' : undefined}
            aria-label={tab.title}
            className={className}
            key={tab.label}
            title={tab.title}
            to={tab.to}
          >
            {content}
          </ScreenLink>
        ) : (
          <span
            aria-current={tab.selected ? 'page' : undefined}
            aria-label={tab.title}
            className={className}
            key={tab.label}
            title={tab.title}
          >
            {content}
          </span>
        )
      })}
    </nav>
  )
}
