import type { ReactNode } from 'react'
import type { AgentKey, PickerChoice } from '../../fixtures/agents'
import { favourites } from '../../fixtures/favourites'
import { menu } from '../../entries/components/common/Menu.mockup'
import type { MenuEntryData } from '../../entries/components/common/menuEntries'
import { classes } from '../../../../../src/ui/components/common/classes'
import { useShortcutHint } from '../common/ShortcutTip'
import { divider, favouritesMenu } from './pickers'
import styles from './PlacedModelMenu.module.css'

/**
 * The open model menu of the picker in `PlacedModelAnchor`, drawn above the
 * page, as the app opens a menu in the top layer of the browser. So no box
 * that clips or scrolls cuts it. A view runs no script, so the screen draws
 * the menu outside every box, and CSS places it at the picker: on the side
 * of `placement` when it fits there, otherwise on the other side. The menu
 * lists the favourites of the viewer first. `sessionAgent` and `fastKey`
 * work as in `ModelPicker`, and a phone shows no key. `label` names the
 * menu, by default "Model and effort". `followLabel` adds a first row, such
 * as "Same as default model", that makes the picker follow another choice
 * again, above a line. `choice` is then the saved choice of the picker.
 * While the picker `following` that other choice, the menu marks only the
 * first row, and it has no Effort and no Fast.
 */
export function PlacedModelMenu(props: {
  choice: PickerChoice
  placement: 'above' | 'below'
  sessionAgent?: AgentKey
  fastKey?: boolean
  label?: string
  followLabel?: string
  following?: boolean
}) {
  const fastHint = useShortcutHint('fast-mode')
  const following = props.followLabel !== undefined && props.following === true
  const follow: MenuEntryData[] = props.followLabel
    ? [{ kind: 'item', label: props.followLabel, checked: following }, divider]
    : []
  return (
    <div className={classes(styles.placed, styles[props.placement])}>
      <menu.Component
        entries={[
          ...follow,
          ...favouritesMenu(props.choice, {
            favourites,
            sessionAgent: props.sessionAgent,
            fastKey: props.fastKey ? fastHint : undefined,
            follows: following,
          }),
        ]}
        label={props.label ?? 'Model and effort'}
        moklyInstance="model-menu"
        placement="point"
      />
    </div>
  )
}

/**
 * The open model picker whose menu `PlacedModelMenu` draws. It names itself
 * as the anchor of that menu. The picker draws no menu of its own.
 */
export function PlacedModelAnchor(props: { children: ReactNode }) {
  return <span className={styles.anchor}>{props.children}</span>
}
