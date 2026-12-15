import type { ReactNode } from 'react'
import { Button } from '@firna/ui/button'
import { ChevronDown } from 'lucide-react'
import type { AgentKey, PickerChoice } from '../../fixtures/agents'
import { favourites as savedFavourites } from '../../fixtures/favourites'
import type { LoginModels } from '../../fixtures/modelLists'
import { noop } from '../../../../../src/ui/noop'
import { useShortcutHint } from '../common/ShortcutTip'
import { useControlSizes } from '../../../../../src/ui/components/common/touch'
import { effortLabel } from './effortLabel'
import { FavouritesMenu, type PickerPlacement } from './FavouritesMenu'
import type { AllModelsLevel } from './modelRows'
import { pickerButtonStyle } from '../../../../../src/ui/components/chat/pickerButton'
import styles from '../../../../../src/ui/components/chat/ModelPicker.module.css'

/**
 * One picker for the model and the effort of the next message, such as
 * "Opus 5.5 High". The effort shows in a muted colour, and so does "Fast"
 * after it while fast mode is on. `open` draws its menu open: the
 * favourites first, then All models, then Effort and the Fast switch, as
 * `FavouritesMenu` says.
 *
 * `favourites` holds the favourites of the menu, by default those of the
 * viewer. With none, the menu starts with All models, as the picker of a
 * Favourites row does, because the row sets one favourite.
 * `allModels` opens All models at one of its levels, with `search` in the
 * search of a long list of models, and `effort` opens the submenu of the
 * efforts. `sessionAgent` is the agent of a session with messages, whose
 * other agents' models and favourites open a new session. `hiddenModels`
 * holds the models that its menu leaves out, with each favourite on one of
 * them. `loginModels` holds the models that only the model lists of the
 * logins name, by default the OpenCode list. `fastKey` marks the
 * picker of a session tab, where the key of Fast mode runs, so its Fast row
 * shows that key on desktop. `menu` takes the place of the open menu, such
 * as nothing where the screen draws the menu above the page.
 *
 * `name` names the picker for a screen reader, by default "Model and
 * effort". `followLabel` takes the place of the choice in the trigger while
 * the picker follows another choice, such as "Same as default model" for
 * the merge queue model before the member picks one.
 */
export function ModelPicker(props: {
  choice: PickerChoice
  open?: boolean
  placement?: PickerPlacement
  sessionAgent?: AgentKey
  hiddenModels?: readonly string[]
  loginModels?: LoginModels
  fastKey?: boolean
  favourites?: readonly PickerChoice[]
  allModels?: AllModelsLevel
  search?: string
  effort?: boolean
  menu?: ReactNode
  name?: string
  followLabel?: string
}) {
  const control = useControlSizes()
  const fastHint = useShortcutHint('fast-mode')
  const { choice } = props
  const effort = effortLabel(choice.effort)
  const speed = choice.fast ? ', Fast' : ''
  const value = props.followLabel ?? `${choice.model}, ${effort}${speed}`
  return (
    <span className={styles.anchor}>
      <Button
        accessibilityLabel={`${props.name ?? 'Model and effort'}: ${value}`}
        content={
          <span
            className={styles.trigger}
            style={{ fontSize: control.labelSize }}
          >
            {props.followLabel ? (
              <span className={styles.model}>{props.followLabel}</span>
            ) : (
              <>
                <span className={styles.model}>{choice.model}</span>
                <span className={styles.effort}>{effort}</span>
                {choice.fast ? <span className={styles.fast}>Fast</span> : null}
              </>
            )}
            <ChevronDown aria-hidden className={styles.chevron} size={12} />
          </span>
        }
        expanded={props.open ?? false}
        hasPopup="menu"
        onPress={noop}
        size="sm"
        style={pickerButtonStyle(control.height)}
        tone="plain"
      />
      {props.open
        ? (props.menu ?? (
            <FavouritesMenu
              allModels={props.allModels}
              choice={choice}
              effort={props.effort}
              fastKey={props.fastKey ? fastHint : undefined}
              favourites={props.favourites ?? savedFavourites}
              hiddenModels={props.hiddenModels}
              loginModels={props.loginModels}
              placement={props.placement ?? 'above-start'}
              search={props.search}
              sessionAgent={props.sessionAgent}
            />
          ))
        : null}
    </span>
  )
}
