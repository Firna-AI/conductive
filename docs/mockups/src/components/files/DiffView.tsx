import { iconButton } from '../../entries/components/common/actions.mockup'
import type { IconKey } from '../../entries/components/common/icons'
import { classes } from '../../../../../src/ui/components/common/classes'
import {
  gapLabel,
  type GapButton,
} from '../../../../../src/ui/components/files/diffLinesCopy'
import { CodeTokens } from './CodeView'
import {
  diffRows,
  type DiffHunk,
  type DiffRow,
  type ShownLines,
} from './diffGaps'
import styles from './code.module.css'

const signs = { context: ' ', added: '+', removed: '−' } as const

const lineClass = {
  context: '',
  added: styles.added,
  removed: styles.removed,
} as const

const gapIcons: Readonly<Record<GapButton, IconKey>> = {
  down: 'arrow-down-from-line',
  up: 'arrow-up-from-line',
  all: 'unfold-vertical',
}

/**
 * The row of a gap: its buttons in the line-number columns, then the `@@`
 * text of the hunk under it. The row of a hunk without hidden lines above
 * it keeps only its text.
 */
function GapRow(props: { row: Extract<DiffRow, { kind: 'gap' }> }) {
  const { row } = props
  if (row.buttons.length === 0) {
    return <div className={styles.hunk}>{row.text}</div>
  }
  return (
    <div className={classes(styles.hunk, styles.gap)}>
      <span className={styles.gapButtons}>
        {row.buttons.map((button) => (
          <iconButton.Component
            icon={gapIcons[button]}
            key={button}
            label={gapLabel(button, row.hidden)}
            moklyInstance={`gap-${row.key}-${button}`}
          />
        ))}
      </span>
      <span className={styles.gapText}>{row.text}</span>
    </div>
  )
}

/**
 * A unified diff with old and new line numbers and syntax colours. It opens
 * with Git's hunks. With the whole new text, each gap of unchanged lines
 * that the patch leaves out has buttons on its row, and `shown` gives the
 * lines of each gap that show. Lines of code repeat and have no key, so
 * each line keeps the plain `CodeTokens`.
 */
export function DiffView(props: {
  hunks: readonly DiffHunk[]
  newContent?: string
  shown?: readonly ShownLines[]
}) {
  const rows = diffRows(props.hunks, props.newContent, props.shown)
  return (
    <div className={styles.scroll} data-mokly-scroll="file-preview">
      <pre className={styles.code}>
        {rows.map((row, index) =>
          row.kind === 'gap' ? (
            <GapRow key={index} row={row} />
          ) : (
            <div
              className={`${styles.line} ${lineClass[row.line.kind]}`}
              key={index}
            >
              <span className={styles.number}>{row.old ?? ''}</span>
              <span className={styles.number}>{row.new ?? ''}</span>
              <span className={styles.sign}>{signs[row.line.kind]}</span>
              <span className={styles.text}>
                <CodeTokens line={row.line.text} />
              </span>
            </div>
          ),
        )}
      </pre>
    </div>
  )
}
