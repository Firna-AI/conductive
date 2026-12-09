import { FoldVertical, UnfoldVertical } from 'lucide-react'
import { ActionButton, IconButton } from '../ui/actions'
import { useFilesLayout } from '../ui/layout'

/** The words of the control in the header of a diff page. */
const linesCopy = {
  /** Shows every line of the file. */
  expand: 'Expand all',
  /** Returns to the hunks of Git, when every line shows. */
  collapse: 'Collapse',
} as const

/**
 * The control of a diff with hidden lines, in the page header: Expand all
 * shows every line of the file, and Collapse returns to the hunks of Git.
 * A phone shows the icon alone, with the same spoken name, so the path
 * keeps its room.
 */
export function DiffLinesControl(props: {
  state: 'expand' | 'collapse'
  onPress: () => void
}) {
  const phone = useFilesLayout() === 'phone'
  const label = linesCopy[props.state]
  const icon = props.state === 'collapse' ? FoldVertical : UnfoldVertical
  if (phone) {
    return <IconButton icon={icon} label={label} onPress={props.onPress} />
  }
  return (
    <ActionButton icon={icon} onPress={props.onPress} tone="plain">
      {label}
    </ActionButton>
  )
}
