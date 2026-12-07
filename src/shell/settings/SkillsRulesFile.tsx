import { useRef, type Ref } from 'react'
import type { InputFrameProps } from '@firna/ui/input'
import { RulesFileField } from '../../ui/components/settings/SkillsRulesFile'
import { skillsRulesFileCopy as copy } from '../../ui/components/settings/skillsRulesFileCopy'
import { ActionButton } from '../ui/actions'

type InputHandle =
  NonNullable<InputFrameProps['inputRef']> extends Ref<infer Handle>
    ? Handle
    : never

/**
 * The Rules file field of an admin, under the Repository field, as the
 * mockups draw it. `suggestion` is the file that the lookup found in the
 * saved repository, which the empty field suggests with Use this file.
 * That action only fills the field, and it moves the focus to the field,
 * because its button goes with the suggestion. Each edit changes only the
 * draft, which Save repository saves with the repository.
 */
export function RulesFile(props: {
  value: string
  cleared: boolean
  suggestion?: string
  onChange: (path: string) => void
  onSubmit: () => void
}) {
  const input = useRef<InputHandle>(null)
  const { suggestion, onChange } = props
  const use =
    suggestion === undefined ? undefined : (
      <ActionButton
        accessibilityLabel={copy.use.spoken(suggestion)}
        onPress={() => {
          onChange(suggestion)
          input.current?.focus()
        }}
      >
        {copy.use.label}
      </ActionButton>
    )
  return (
    <RulesFileField
      cleared={props.cleared}
      inputRef={input}
      onChangeText={onChange}
      onSubmitEditing={props.onSubmit}
      suggestion={suggestion}
      use={use}
      value={props.value}
    />
  )
}
