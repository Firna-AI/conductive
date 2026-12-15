import { defined } from '../../defined'
import type { MenuEntryData } from '../../entries/components/common/menuEntries'
import {
  effortsFor,
  offersFast,
  type AgentKey,
  type PickerChoice,
} from '../../fixtures/agents'
import { sameChoice } from '../../fixtures/favourites'
import type { Shortcut } from '../../../../../src/ui/components/common/KeyChips'
import { effortLabel } from './effortLabel'
import { modelRows, newSession, type ModelOffer } from './modelRows'

export const divider: MenuEntryData = { kind: 'divider' }

/**
 * The rows of the submenu of one agent in All models, with the current
 * model marked (OpenCode decision 9 D). In a session with messages, each
 * model of another agent opens a new session, and the draft moves there
 * (decision 51). The external link icon marks each of those models, and a
 * screen reader says "New session" for it. `query` holds the words of the
 * search of a long list.
 */
export function modelEntries(
  choice: PickerChoice,
  agent: AgentKey,
  options: { sessionAgent?: AgentKey; offer?: ModelOffer; query?: string },
): MenuEntryData[] {
  const { sessionAgent } = options
  return modelRows(
    agent,
    (model): MenuEntryData => ({
      kind: 'item',
      label: model,
      ...newSession(sessionAgent !== undefined && agent !== sessionAgent),
      checked: agent === choice.agent && model === choice.model,
    }),
    options.offer ?? {},
    options.query,
  )
}

/**
 * The models of one agent in the list of Add a favourite in the Favourites
 * section, as the submenu of that agent in All models holds them (model
 * favourites decision 4 D, OpenCode decision 9 D). The list has no current
 * choice, so it marks no model, and it has no efforts and no Fast row.
 * `pointed` is the model under the pointer.
 */
export function addFavouriteEntries(
  agent: AgentKey,
  pointed: string,
  offer: ModelOffer = {},
): MenuEntryData[] {
  return modelRows(
    agent,
    (model) => ({ kind: 'item', label: model, highlighted: model === pointed }),
    offer,
  )
}

/**
 * A line, then Effort, with the current effort after it in the muted
 * colour. Its submenu holds the efforts of the chosen model, with the
 * current effort marked, as `effortChoices` gives them. The Fast switch of
 * a model that offers fast mode follows it. `fastKey` is the key of Fast
 * mode, which the Fast row shows before its switch where the key runs
 * (fast mode decision 258). `open` draws the submenu of Effort open.
 */
function effortEntries(
  choice: PickerChoice,
  fastKey?: Shortcut,
  open?: boolean,
): MenuEntryData[] {
  const fast: MenuEntryData[] = offersFast(choice)
    ? [
        {
          kind: 'switch',
          label: 'Fast',
          on: choice.fast === true,
          ...defined({ shortcut: fastKey }),
        },
      ]
    : []
  return [
    divider,
    {
      kind: 'item',
      label: 'Effort',
      muted: effortLabel(choice.effort),
      submenu: open ? 'open' : 'closed',
    },
    ...fast,
  ]
}

/**
 * The efforts of the chosen model, with the current effort marked: the
 * rows of the submenu of Effort. A model that the operator does not list
 * has one row, Default.
 */
export function effortChoices(choice: PickerChoice): MenuEntryData[] {
  return effortsFor(choice).map((effort): MenuEntryData => ({
    kind: 'item',
    label: effortLabel(effort),
    checked: effort === choice.effort,
  }))
}

/** What the model menu with favourites shows besides the current choice. */
type FavouritesMenuOptions = {
  /** The favourites of the member, in the order of the menu. */
  favourites: readonly PickerChoice[]
  /** The agent of a session with messages, as `modelEntries` says. */
  sessionAgent?: AgentKey
  /** The labels of the models that the menu leaves out. */
  hiddenModels?: readonly string[]
  /** The key of Fast mode, as `effortEntries` says. */
  fastKey?: Shortcut
  /** The submenu of All models is open. */
  allModels?: boolean
  /** The submenu of Effort is open. */
  effort?: boolean
  /**
   * The picker follows another choice, such as the default model, so the
   * menu marks no favourite and has no Effort and no Fast.
   */
  follows?: boolean
}

/**
 * The favourites that the menu shows: each one whose model the menu does
 * not leave out, such as a model that the list of an own endpoint does not
 * name. The others stay saved.
 */
export function shownFavourites(
  favourites: readonly PickerChoice[],
  hiddenModels: readonly string[] = [],
): readonly PickerChoice[] {
  return favourites.filter(
    (favourite) => !hiddenModels.includes(favourite.model),
  )
}

/** The words after the model of a favourite: its effort, and Fast if on. */
function favouriteWords(choice: PickerChoice): string {
  return `${effortLabel(choice.effort)}${choice.fast ? ' Fast' : ''}`
}

/**
 * The model menu with favourites. Each favourite shows the mark of its
 * agent, then its model, with its effort and Fast in the muted colour
 * (OpenCode decision 9 D). The menu marks the one that is the current
 * choice exactly. A favourite of another agent opens a new session, as a
 * model of that agent does. A line follows, then All models, whose submenu
 * lists the agents, each with the submenu of its models. Effort follows,
 * whose submenu holds the efforts of the current model, and the Fast
 * switch. With no favourite to show, the menu starts with All models
 * (model favourites decision 6), so it stays short however many models the
 * app offers. A menu that `follows` another choice marks no row and ends
 * with All models.
 */
export function favouritesMenu(
  choice: PickerChoice,
  options: FavouritesMenuOptions,
): MenuEntryData[] {
  const rows = shownFavourites(options.favourites, options.hiddenModels).map(
    (favourite): MenuEntryData => ({
      kind: 'item',
      label: favourite.model,
      mark: { kind: 'agent', agent: favourite.agent },
      muted: favouriteWords(favourite),
      ...newSession(
        options.sessionAgent !== undefined &&
          favourite.agent !== options.sessionAgent,
      ),
      checked: !options.follows && sameChoice(favourite, choice),
    }),
  )
  return [
    ...rows,
    ...(rows.length > 0 ? [divider] : []),
    {
      kind: 'item',
      label: 'All models',
      submenu: options.allModels ? 'open' : 'closed',
    },
    ...(options.follows
      ? []
      : effortEntries(choice, options.fastKey, options.effort)),
  ]
}
