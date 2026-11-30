import { SegmentedControl } from '@firna/ui/segmented'
import { Code, Eye, FileDiff, type LucideIcon } from 'lucide-react'
import { useControlSizes } from '../ui/layout'

/**
 * The view that a switch offers beside Preview: the source of a file tab
 * or a skill tab, or the diff of a diff tab.
 */
type OtherView = 'source' | 'diff'

const otherViews: Readonly<
  Record<OtherView, { label: string; icon: LucideIcon }>
> = {
  source: { label: 'Source', icon: Code },
  diff: { label: 'Diff', icon: FileDiff },
}

/**
 * The switch between the rendered file and its source, or between the
 * rendered file and its diff. Preview comes first, and each view shows
 * only its icon, with its name for a screen reader.
 */
export function ViewSwitch<Other extends OtherView>(props: {
  /** The view beside Preview. */
  other: Other
  mode: 'preview' | Other
  onChange: (mode: 'preview' | Other) => void
}) {
  const { field } = useControlSizes()
  const { label, icon } = otherViews[props.other]
  return (
    <SegmentedControl
      accessibilityLabel="Show"
      iconOnly
      onChange={props.onChange}
      options={[
        { label: 'Preview', value: 'preview', icon: Eye },
        { label, value: props.other, icon },
      ]}
      size={field}
      value={props.mode}
    />
  )
}
