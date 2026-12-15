import type { CSSProperties } from 'react'
import styles from './ToolGroup.module.css'

/** The most characters of the start of a target that never shrink. */
const WHOLE_CHARACTERS = 16

/** The style that hands the width that the target keeps to its CSS. */
type TargetStyle = CSSProperties & Record<'--target-whole', string>

/**
 * The target of a tool call, such as `Agent` or a path, in a monospace
 * font. When the line is too narrow, the target keeps at least its first
 * 16 characters, so a short target, such as `Agent`, stays whole beside a
 * long detail. A longer target shrinks with the detail and ends with an
 * ellipsis.
 */
export function CallTarget(props: { target: string }) {
  const characters = Math.min([...props.target].length, WHOLE_CHARACTERS)
  const style: TargetStyle = { '--target-whole': `${characters}ch` }
  return (
    <span className={styles.target} style={style}>
      {props.target}
    </span>
  )
}
