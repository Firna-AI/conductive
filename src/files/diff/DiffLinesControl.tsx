import { FoldVertical, UnfoldVertical } from 'lucide-react'
import { diffLinesCopy } from '../../ui/components/files/diffLinesCopy'
import { ActionButton, IconButton } from '../ui/actions'
import { useFilesLayout } from '../ui/layout'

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
  const collapse = props.state === 'collapse'
  const label = collapse ? diffLinesCopy.collapse : diffLinesCopy.expandAll
  const icon = collapse ? FoldVertical : UnfoldVertical
  if (phone) {
    return <IconButton icon={icon} label={label} onPress={props.onPress} />
  }
  return (
    <ActionButton icon={icon} onPress={props.onPress} tone="plain">
      {label}
    </ActionButton>
  )
}
