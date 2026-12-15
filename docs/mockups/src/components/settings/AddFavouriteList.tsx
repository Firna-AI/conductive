import { agentNames, type AgentKey } from '../../fixtures/agents'
import { pickedModel } from '../../fixtures/favourites'
import { menu } from '../../entries/components/common/Menu.mockup'
import type { MenuEntryData } from '../../entries/components/common/menuEntries'
import { sheet } from '../../entries/components/common/Sheet.mockup'
import { classes } from '../../../../../src/ui/components/common/classes'
import { agentRows } from '../chat/modelRows'
import { addFavouriteEntries, divider } from '../chat/pickers'
import pairStyles from '../chat/FavouritesMenu.module.css'

/** The label of the button that adds a favourite, and the name of its list. */
export const addLabel = 'Add a favourite'

/** The agent of `pickedModel`, whose models the open list shows. */
const pickedAgent: AgentKey = 'claude'

/** The models of `pickedAgent` in the list, with `pickedModel` pointed. */
function pickedAgentModels(hidden?: readonly string[]): MenuEntryData[] {
  return addFavouriteEntries(pickedAgent, pickedModel, { hiddenModels: hidden })
}

/**
 * The list of Add a favourite in a sheet, as a phone opens it. The list is
 * a menu of the section, not a model picker, so it stays a sheet on a
 * phone, as the other menus of the shell do (model favourites decision
 * 5 B). It lists the agents, as All models does (OpenCode decision 9 D).
 * A press on an agent shows its models in their place, with Back at the
 * top and the name of the agent under it. The sheet shows the models of
 * `pickedAgent`, with the row of `pickedModel` under the finger.
 */
export function AddFavouriteSheet(props: { hiddenModels?: readonly string[] }) {
  const back: MenuEntryData = {
    kind: 'item',
    label: 'Back',
    icon: 'chevron-left',
  }
  return (
    <sheet.Component moklyInstance="add-favourite-sheet" title={addLabel}>
      <menu.Component
        entries={[
          back,
          divider,
          { kind: 'label', label: agentNames[pickedAgent] },
          ...pickedAgentModels(props.hiddenModels),
        ]}
        label={addLabel}
        moklyInstance="add-favourite-list"
        placement="sheet"
      />
    </sheet.Component>
  )
}

/**
 * The list of Add a favourite below the button on a computer: the agents,
 * each with its mark, and the models of `pickedAgent` beside its row.
 */
export function AddFavouriteList(props: { hidden: readonly string[] }) {
  return (
    <div className={classes(pairStyles.pair, pairStyles['below-start'])}>
      <menu.Component
        entries={agentRows(pickedAgent)}
        label={addLabel}
        moklyInstance="add-favourite-list"
        placement="point"
      />
      <menu.Component
        entries={pickedAgentModels(props.hidden)}
        label={agentNames[pickedAgent]}
        moklyInstance="add-favourite-models"
        placement="point"
      />
    </div>
  )
}
