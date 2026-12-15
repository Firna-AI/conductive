import { agentNames, type AgentKey } from '../../fixtures/agents'
import { menu } from '../../entries/components/common/Menu.mockup'
import type { MenuEntryData } from '../../entries/components/common/menuEntries'
import { classes } from '../../../../../src/ui/components/common/classes'
import type { MenuPlacement } from '../../../../../src/ui/components/common/Menu'
import { SearchField } from '../common/SearchField'
import menuStyles from '../../../../../src/ui/components/common/Menu.module.css'
import styles from './ModelSearchMenu.module.css'

/** The label and the placeholder of the search of a long list of models. */
const searchLabel = 'Search models'

/** The line in place of the rows when no model matches the search. */
function noMatch(query: string): string {
  return `No model matches “${query.trim()}”.`
}

/**
 * The submenu of the models of one agent when its list is long (OpenCode
 * decision 9 D): a search field at its top, then each model whose name
 * holds the words of the search. The rows scroll under the search. With no
 * match, a line takes the place of the rows. `head` holds the rows above
 * the search where the submenu shows in place of the menu, on a phone:
 * Back, and the name of the agent. `placement` places it beside its
 * picker, or at a point beside the menu.
 */
export function ModelSearchMenu(props: {
  agent: AgentKey
  query: string
  entries: readonly MenuEntryData[]
  head?: readonly MenuEntryData[]
  placement: Exclude<MenuPlacement, 'sheet'> | 'point'
}) {
  const name = agentNames[props.agent]
  return (
    <div
      aria-label={name}
      className={classes(
        menuStyles.menu,
        menuStyles[props.placement],
        styles.box,
      )}
      role="group"
    >
      {props.head ? (
        <menu.Component
          entries={props.head}
          label={name}
          moklyInstance="search-head"
          placement="point"
        />
      ) : null}
      <SearchField
        label={searchLabel}
        placeholder={searchLabel}
        query={props.query}
      />
      {props.entries.length > 0 ? (
        <menu.Component
          entries={props.entries}
          label={`${name} models`}
          moklyInstance="search-rows"
          placement="point"
        />
      ) : (
        <p className={styles.line} role="status">
          {noMatch(props.query)}
        </p>
      )}
    </div>
  )
}
