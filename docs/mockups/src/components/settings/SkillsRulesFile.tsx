import { Input } from '@firna/ui/input'
import { noop } from '../../../../../src/ui/noop'
import { useControlSizes } from '../../../../../src/ui/components/common/touch'
import type { SkillsViewer } from '../../../../../src/ui/components/settings/skillsCopy'
import { actionButton } from '../../entries/components/common/actions.mockup'
import type { IconKey } from '../../entries/components/common/icons'
import { inlineText } from '../../entries/components/common/InlineText.mockup'
import { notice } from '../../entries/components/common/Notice.mockup'
import {
  type RulesFileCause,
  type RulesFileLookup,
  rulesFileNoticeText,
  skillsRulesFileCopy as copy,
} from './skillsRulesFileCopy'
import styles from './SkillsRulesFile.module.css'

/**
 * The rules file of the repository that the Skills section names: the
 * saved path, or empty text while the org has none, the text of the field
 * while an admin has not saved a change, and what the lookup of the saved
 * repository found. The section has a rules file only while its field, or
 * the saved value of a read-only section, names a repository.
 */
export type SkillsRules = {
  saved: string
  draft?: string
  lookup?: RulesFileLookup
}

/**
 * The suggestion of an empty field: a file that the lookup found in the
 * saved repository, and the one action that fills the field with its path.
 * The action saves nothing, so nothing loads until an admin saves.
 */
function Suggestion(props: { path: string }) {
  return (
    <div className={styles.suggestion}>
      <span className={styles.found}>
        <inlineText.Component
          moklyInstance="rules-file-found"
          text={copy.suggestion(props.path)}
        />
      </span>
      <actionButton.Component
        accessibilityLabel={copy.use.spoken(props.path)}
        moklyInstance="use-rules-file"
      >
        {copy.use.label}
      </actionButton.Component>
    </div>
  )
}

/**
 * The Rules file field of an admin, under the Repository field. It takes a
 * path in the repository. While it is empty, it suggests the file of
 * `suggestion`, which the lookup found. `cleared` marks a saved path that a
 * change of the repository cleared, so the hint of the empty field first
 * says why. Save repository saves the field with the repository.
 */
export function RulesFileField(props: {
  value: string
  cleared: boolean
  suggestion?: string
}) {
  const { field } = useControlSizes()
  const empty = props.value === ''
  return (
    <div className={styles.field}>
      <Input
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect={false}
        hint={
          props.cleared && empty ? `${copy.cleared} ${copy.hint}` : copy.hint
        }
        label={copy.label}
        onChangeText={noop}
        placeholder={copy.placeholder}
        size={field}
        spellCheck={false}
        value={props.value}
      />
      {props.suggestion !== undefined && empty ? (
        <Suggestion path={props.suggestion} />
      ) : null}
    </div>
  )
}

/** The icon of each notice of a saved path. */
const noticeIcons: Readonly<Record<RulesFileCause, IconKey>> = {
  missing: 'file-x',
  large: 'file-warning',
}

/**
 * The notice of a saved path, among the results of the lookup: no file of
 * the tree, or a file over 32 KB. It belongs to the saved path, so unsaved
 * text in the field does not change it, and its title names that path. It
 * is neutral, because the lookup worked, and a large file still loads.
 */
export function RulesFileNotice(props: {
  cause: RulesFileCause
  path: string
  viewer: SkillsViewer
}) {
  const text = rulesFileNoticeText(props)
  return (
    <notice.Component
      body={text.body}
      icon={noticeIcons[props.cause]}
      moklyInstance="notice"
      title={text.title}
    />
  )
}

/**
 * The saved path as a row of the read-only details, under the repository.
 * The path shows as code, and the row is data for the registered list.
 */
export function rulesFileDetail(path: string): {
  term: string
  value: string
  mono: boolean
} {
  return { term: copy.label, value: path, mono: true }
}
