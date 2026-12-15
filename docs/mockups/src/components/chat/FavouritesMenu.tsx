import type { CSSProperties, ReactNode } from 'react'
import {
  agentKeys,
  agentNames,
  type AgentKey,
  type PickerChoice,
} from '../../fixtures/agents'
import type { LoginModels } from '../../fixtures/modelLists'
import { defined } from '../../defined'
import { menu } from '../../entries/components/common/Menu.mockup'
import type { MenuEntryData } from '../../entries/components/common/menuEntries'
import { modelSearchMenu } from '../../entries/components/chat/ModelSearchMenu.mockup'
import { classes } from '../../../../../src/ui/components/common/classes'
import type { Shortcut } from '../../../../../src/ui/components/common/KeyChips'
import type { MenuPlacement } from '../../../../../src/ui/components/common/Menu'
import { useTouch } from '../../../../../src/ui/components/common/touch'
import {
  agentRows,
  hasSearch,
  type AllModelsLevel,
  type ModelOffer,
} from './modelRows'
import {
  divider,
  effortChoices,
  favouritesMenu,
  modelEntries,
  shownFavourites,
} from './pickers'
import styles from './FavouritesMenu.module.css'

/** Where the model menu opens beside its picker. */
export type PickerPlacement = Exclude<MenuPlacement, 'sheet'>

/** One open submenu: its name, its Mokly name, its rows, and its search. */
type Submenu = {
  label: string
  instance: string
  entries: MenuEntryData[]
  /** The words of the search of a long list of models. */
  search?: string
}

/** What the open submenus of the menu need. */
type SubmenuProps = {
  choice: PickerChoice
  allModels?: AllModelsLevel
  search?: string
  effort?: boolean
  sessionAgent?: AgentKey
  offer: ModelOffer
}

/**
 * The open submenus, from the menu outwards: Effort, or All models with
 * the list of the agents, then the submenu of the models of the open
 * agent, with a search when its list is long.
 */
function submenusOf(props: SubmenuProps): Submenu[] {
  if (props.effort) {
    const entries = effortChoices(props.choice)
    return [{ label: 'Effort', instance: 'effort', entries }]
  }
  if (props.allModels === undefined) return []
  const open = props.allModels === 'agents' ? undefined : props.allModels
  const agents: Submenu = {
    label: 'All models',
    instance: 'all-models',
    entries: agentRows(open),
  }
  if (open === undefined) return [agents]
  const search = hasSearch(open, props.offer) ? (props.search ?? '') : undefined
  const entries = modelEntries(props.choice, open, {
    sessionAgent: props.sessionAgent,
    offer: props.offer,
    query: search,
  })
  return [
    agents,
    { label: agentNames[open], instance: `${open}-models`, entries, search },
  ]
}

/** One submenu, as a menu, or with its search. `head` comes before it. */
function SubmenuBox(props: {
  submenu: Submenu
  agent?: AgentKey
  placement: PickerPlacement | 'point'
  head?: MenuEntryData[]
}) {
  const { submenu } = props
  if (submenu.search !== undefined && props.agent !== undefined) {
    return (
      <modelSearchMenu.Component
        agent={props.agent}
        entries={submenu.entries}
        moklyInstance={submenu.instance}
        placement={props.placement}
        query={submenu.search}
        {...defined({ head: props.head })}
      />
    )
  }
  return (
    <menu.Component
      entries={[...(props.head ?? []), ...submenu.entries]}
      label={submenu.label}
      moklyInstance={submenu.instance}
      placement={props.placement}
    />
  )
}

/**
 * The model menu of a picker, drawn open beside it, with the rows of
 * `favouritesMenu`. `allModels` opens All models: the list of the agents,
 * or with it the submenu of the models of one agent (OpenCode decision
 * 9 D). `search` holds the words in the search of a long list of models.
 * `effort` opens the submenu of the efforts. A submenu shows beside its
 * row on a computer. On a phone the deepest open submenu shows in place of
 * the menu, with Back at its top, and the submenu of an agent names the
 * agent under Back. A menu with no favourite to show starts with All
 * models, so its submenu starts level with the top of the menu.
 * `loginModels` holds the models that only the model lists of the logins
 * name, by default the OpenCode list.
 */
export function FavouritesMenu(props: {
  choice: PickerChoice
  favourites: readonly PickerChoice[]
  placement: PickerPlacement
  allModels?: AllModelsLevel
  search?: string
  effort?: boolean
  sessionAgent?: AgentKey
  hiddenModels?: readonly string[]
  loginModels?: LoginModels
  fastKey?: Shortcut
}) {
  const phone = useTouch()
  const offer: ModelOffer = {
    hiddenModels: props.hiddenModels,
    loginModels: props.loginModels,
  }
  const efforts = props.effort === true
  const submenus = submenusOf({ ...props, offer })
  const open =
    efforts || props.allModels === 'agents' ? undefined : props.allModels
  const deepest = submenus.at(-1)
  if (deepest && phone) {
    const back: MenuEntryData = {
      kind: 'item',
      label: 'Back',
      icon: 'chevron-left',
    }
    // The submenu of an agent names the agent under Back.
    const name: MenuEntryData[] =
      open && submenus.length > 1
        ? [{ kind: 'label', label: agentNames[open] }]
        : []
    return (
      <SubmenuBox
        agent={open}
        head={[back, divider, ...name]}
        placement={props.placement}
        submenu={deepest}
      />
    )
  }
  const rows = shownFavourites(props.favourites, props.hiddenModels).length
  const entries = favouritesMenu(props.choice, {
    favourites: props.favourites,
    sessionAgent: props.sessionAgent,
    hiddenModels: props.hiddenModels,
    fastKey: props.fastKey,
    allModels: props.allModels !== undefined && !efforts,
    effort: efforts,
  })
  if (!deepest) {
    return (
      <menu.Component
        entries={entries}
        label="Model and effort"
        moklyInstance="model-menu"
        placement={props.placement}
      />
    )
  }
  // A long list with its search rises above the menu, as a menu that does
  // not fit below its row moves up.
  const boxes: ReactNode[] = submenus.map((submenu, index) => (
    <div
      className={classes(
        styles.submenu,
        index > 0 && styles.deeper,
        index > 0 && submenu.search !== undefined && styles.rise,
      )}
      key={submenu.instance}
    >
      <SubmenuBox
        agent={index > 0 ? open : undefined}
        placement="point"
        submenu={submenu}
      />
    </div>
  ))
  return (
    <div
      className={classes(styles.pair, styles[props.placement])}
      style={
        {
          '--submenu-rows': rows + (efforts ? 1 : 0),
          '--submenu-lines': (rows > 0 ? 1 : 0) + (efforts ? 1 : 0),
          '--agent-row': open ? agentKeys.indexOf(open) : 0,
        } as CSSProperties
      }
    >
      <menu.Component
        entries={entries}
        label="Model and effort"
        moklyInstance="model-menu"
        placement="point"
      />
      {boxes}
    </div>
  )
}
