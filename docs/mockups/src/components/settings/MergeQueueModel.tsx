import { defaultChoice, mergeQueueChoice } from '../../fixtures/agents'
import { modelPicker } from '../../entries/components/chat/ModelPicker.mockup'
import { placedModelAnchor } from '../../entries/components/chat/PlacedModelMenu.mockup'
import { section } from '../../entries/components/settings/Section.mockup'
import { inlineError } from '../../entries/components/common/InlineError.mockup'
import { defined } from '../../defined'
import { classes } from '../../../../../src/ui/components/common/classes'
import sectionStyles from '../../../../../src/ui/components/settings/AccountSections.module.css'
import {
  mergeQueueLine,
  mergeQueueModelHint,
  mergeQueueModelName,
  mergeQueueModelNotSaved,
  mergeQueueTitle,
  sameAsDefaultModel,
} from '../../../../../src/ui/components/settings/mergeQueueModelCopy'
import styles from '../../../../../src/ui/components/settings/MergeQueueModel.module.css'

/**
 * The merge queue model of the member: "Same as default model", which
 * follows the default model of new workspaces, or a model that the member
 * saved.
 */
export type MergeQueueModel = 'same' | 'saved'

/**
 * The Merge queue section of Preferences, after New workspaces: the model,
 * the effort, and the speed of each session that the merge queue starts to
 * rebase a pull request that the member added, with a helper line under the
 * picker. The picker reads "Same as default model" until the member picks a
 * model. Its menu then starts with "Same as default model", which clears the
 * saved model. Each change saves at once. `menuOpen` names the picker as the
 * anchor of that menu, which the screen draws above the page with
 * `PlacedModelMenu`. `saveFailed` draws the error of a failed save between
 * the picker and the helper line. The picker keeps the saved model.
 */
export function MergeQueueSection(props: {
  model: MergeQueueModel
  menuOpen: boolean
  saveFailed: boolean
}) {
  const saved = props.model === 'saved'
  const picker = (
    <modelPicker.Component
      choice={saved ? mergeQueueChoice : defaultChoice}
      menu={false}
      moklyInstance="merge-queue-model"
      name={mergeQueueModelName}
      open={props.menuOpen}
      {...defined({ followLabel: saved ? undefined : sameAsDefaultModel })}
    />
  )
  return (
    <section.Component
      description={mergeQueueLine}
      moklyInstance="merge-queue"
      title={mergeQueueTitle}
    >
      <div className={sectionStyles.defaults}>
        <span className={sectionStyles.defaultsLabel}>Model and effort</span>
        <div className={classes(sectionStyles.defaultsWide, styles.field)}>
          {props.menuOpen ? (
            <placedModelAnchor.Component moklyInstance="merge-queue-model-anchor">
              {picker}
            </placedModelAnchor.Component>
          ) : (
            picker
          )}
          {props.saveFailed ? (
            <inlineError.Component
              moklyInstance="merge-queue-not-saved"
              text={mergeQueueModelNotSaved}
            />
          ) : null}
          <span className={styles.hint}>{mergeQueueModelHint}</span>
        </div>
      </div>
    </section.Component>
  )
}
