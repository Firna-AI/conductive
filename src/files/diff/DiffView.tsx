import { useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react'
import type { GapButton } from '../../ui/components/files/diffLinesCopy'
import type { Token } from '../code/highlight'
import { digitStyle, LineText } from '../code/CodeView'
import { languageOf } from '../code/languages'
import { classes } from '../ui/classes'
import { useHeldRow, useKeptScroll } from '../ui/kept-scroll'
import { focusClass } from '../ui/layout'
import { CodeBox } from '../code/CodeBox'
import styles from '../code/code.module.css'
import type { DiffGaps } from './diff-gaps'
import { viewRows } from './diff-rows'
import { GapRow } from './GapRow'
import { diffSides, highlightDiff, newLineTokens } from './highlight-diff'
import type { DiffRow } from './parse-patch'
import { firstLineOfWhole, type GapShown } from './shown-lines'

/** The gaps of hidden lines of a diff, their shown lines, and the action that shows more. */
export interface DiffViewLines {
  gaps: DiffGaps
  /** The shown lines of each gap, by its index. */
  shown: readonly GapShown[]
  onShow: (gap: number, button: GapButton) => void
}

const signs = { context: ' ', added: '+', removed: '−' } as const

const lineClass = {
  context: undefined,
  added: styles.added,
  removed: styles.removed,
} as const

/** The largest line number that the diff can show, with its hidden lines. */
function lastLine(rows: readonly DiffRow[], gaps: DiffGaps | null): number {
  let last = 0
  for (const row of rows) {
    if (row.kind === 'hunk' || row.kind === 'note') continue
    last = Math.max(last, row.oldLine ?? 0, row.newLine ?? 0)
  }
  const end = gaps?.gaps[gaps.gaps.length - 1]
  if (!end) return last
  return Math.max(last, end.old + end.size - 1, end.new + end.size - 1)
}

/**
 * A row of code: its old and new line numbers, its sign, and its text.
 * A `focusable` row can take the focus from code, through `ref`, and
 * shows it.
 */
function Line(props: {
  kind: keyof typeof signs
  oldLine: number | null
  newLine: number | null
  text: string
  tokens: Token[] | null
  focusable?: boolean
  ref?: Ref<HTMLDivElement>
}) {
  const { focusable = false, ref } = props
  return (
    <div
      className={classes(
        styles.line,
        lineClass[props.kind],
        focusable && focusClass,
      )}
      ref={ref}
      tabIndex={focusable ? -1 : undefined}
    >
      <span className={styles.number}>{props.oldLine ?? ''}</span>
      <span className={styles.number}>{props.newLine ?? ''}</span>
      <span className={styles.sign}>{signs[props.kind]}</span>
      <LineText
        tokens={props.tokens ?? [{ kind: 'plain', text: props.text }]}
      />
    </div>
  )
}

/**
 * A unified diff with the old and the new line numbers, and syntax colours
 * for the language of `name`. The whole old and new files, when present,
 * give the colours of lines inside a comment or a string that opens above
 * a hunk. A diff tab keeps its scroll offset.
 *
 * With `lines`, each gap of hidden unchanged lines shows its shown lines,
 * as unchanged lines with the colours of the new file, and its row has the
 * buttons that show more. After a press, the pressed row keeps
 * its place on the screen. A press that shows the whole gap removes its
 * row and the pressed button, so the first line that the press showed
 * takes the focus.
 */
export function DiffView(props: {
  rows: readonly DiffRow[]
  name: string
  oldContent: string | null
  newContent: string | null
  lines?: DiffViewLines
}) {
  const { rows, name, oldContent, newContent, lines } = props
  const gaps = lines?.gaps ?? null
  const shown = lines?.shown
  const box = useKeptScroll('diff')
  const hold = useHeldRow(box)
  const style = useMemo(() => digitStyle(lastLine(rows, gaps)), [rows, gaps])
  const sides = useMemo(
    () => diffSides(languageOf(name), oldContent, newContent),
    [name, oldContent, newContent],
  )
  const tokens = useMemo(() => highlightDiff(rows, sides), [rows, sides])
  const shownRows = useMemo(
    () => viewRows(rows, gaps, shown ?? []),
    [rows, gaps, shown],
  )
  // A new object at each press, so a second press that shows the same
  // line focuses it again.
  const [focus, setFocus] = useState<{ line: number } | null>(null)
  const focused = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (focus) focused.current?.focus({ preventScroll: true })
  }, [focus])
  const show = (gap: number, button: GapButton, row: HTMLElement | null) => {
    hold(row)
    const at = gaps?.gaps[gap]
    const atShown = shown?.[gap]
    const line = at && atShown ? firstLineOfWhole(at, atShown, button) : null
    setFocus(line === null ? null : { line })
    lines?.onShow(gap, button)
  }
  return (
    <CodeBox ref={box} label="Diff">
      <pre className={styles.code} style={style}>
        {shownRows.map((view) => {
          if (view.kind === 'gap') {
            return <GapRow key={view.key} onShow={show} row={view} />
          }
          if (view.kind === 'shown') {
            const focusable = view.newLine === focus?.line
            return (
              <Line
                focusable={focusable}
                key={view.key}
                kind="context"
                newLine={view.newLine}
                oldLine={view.oldLine}
                ref={focusable ? focused : undefined}
                text={view.text}
                tokens={newLineTokens(sides, view.newLine)}
              />
            )
          }
          const row = rows[view.index]
          if (row.kind === 'hunk' || row.kind === 'note') {
            const className = row.kind === 'hunk' ? styles.hunk : styles.note
            return (
              <div className={className} key={view.key}>
                {row.text}
              </div>
            )
          }
          return (
            <Line
              key={view.key}
              kind={row.kind}
              newLine={row.newLine}
              oldLine={row.oldLine}
              text={row.text}
              tokens={tokens?.[view.index] ?? null}
            />
          )
        })}
      </pre>
    </CodeBox>
  )
}
