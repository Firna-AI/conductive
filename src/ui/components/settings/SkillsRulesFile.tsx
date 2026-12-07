import type { ReactNode } from 'react'
import { Input, type InputProps } from '@firna/ui/input'
import { FileWarning, FileX, type LucideIcon } from 'lucide-react'
import { noop } from '../../noop'
import { InlineText } from '../common/InlineText'
import { Notice } from '../common/Notice'
import { useControlSizes } from '../common/touch'
import type { SkillsViewer } from './skillsCopy'
import {
  type RulesFileCause,
  rulesFileNoticeText,
  skillsRulesFileCopy as copy,
} from './skillsRulesFileCopy'
import styles from './SkillsRulesFile.module.css'

/**
 * The Rules file field of an admin, under the Repository field. It takes a
 * path in the repository. While it is empty, and the lookup of the saved
 * repository found the file of `suggestion`, a line under the hint names
 * that file, with `use`, its one action, Use this file, which only fills
 * the field. So nothing loads until an admin saves. `cleared` marks a saved
 * path that a change of the repository cleared, so the hint of the empty
 * field first says why. Save repository saves the field with the
 * repository. Without `onChangeText`, the field shows its value only.
 */
export function RulesFileField(props: {
  value: string
  cleared: boolean
  suggestion?: string
  use?: ReactNode
  onChangeText?: (text: string) => void
  onSubmitEditing?: () => void
  inputRef?: InputProps['inputRef']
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
        inputRef={props.inputRef}
        label={copy.label}
        onChangeText={props.onChangeText ?? noop}
        onSubmitEditing={props.onSubmitEditing}
        placeholder={copy.placeholder}
        size={field}
        spellCheck={false}
        value={props.value}
      />
      {props.suggestion !== undefined && empty ? (
        <div className={styles.suggestion}>
          <span className={styles.found}>
            <InlineText text={copy.suggestion(props.suggestion)} />
          </span>
          {props.use}
        </div>
      ) : null}
    </div>
  )
}

/** The icon of each notice of a saved path. */
const noticeIcons: Readonly<Record<RulesFileCause, LucideIcon>> = {
  missing: FileX,
  large: FileWarning,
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
    <Notice
      body={text.body}
      icon={noticeIcons[props.cause]}
      title={text.title}
    />
  )
}
