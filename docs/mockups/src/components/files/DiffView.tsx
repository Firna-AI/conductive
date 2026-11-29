import type { DiffHunkStart, DiffLine } from '../../fixtures/fileContents'
import { CodeTokens, Tokens, tokensOf } from './CodeView'
import type { Token } from './highlight'
import styles from './code.module.css'

type Hunk = { start: DiffHunkStart; lines: readonly DiffLine[] }

const signs = { context: ' ', added: '+', removed: '−' } as const

const lineClass = {
  context: '',
  added: styles.added,
  removed: styles.removed,
} as const

/**
 * The coloured tokens of each line of a hunk, in the colours of the
 * language of `path`, or none without a path.
 */
function hunkTokens(
  hunk: Hunk,
  path: string | undefined,
): Token[][] | undefined {
  if (path === undefined) return undefined
  const texts = hunk.lines.map((line) =>
    line.kind === 'hunk' ? '' : line.text,
  )
  return tokensOf(texts, path)
}

/**
 * A unified diff with old and new line numbers and syntax colours. With the
 * path of the file, the lines take the colours that the code view of the
 * app gives the language of its name, such as HTML, as the diff of the app
 * does. Without it, the small TypeScript highlighter of the mockups colours
 * each line. Lines of code repeat and have no key, so each line keeps its
 * plain tokens.
 */
export function DiffView(props: { hunks: readonly Hunk[]; path?: string }) {
  const rows = props.hunks.flatMap((hunk) => {
    const tokens = hunkTokens(hunk, props.path)
    let oldLine = hunk.start.old
    let newLine = hunk.start.new
    return hunk.lines.map((line, index) => {
      if (line.kind === 'hunk') {
        return { line, old: '', new: '', tokens: undefined }
      }
      const old = line.kind === 'added' ? '' : String(oldLine++)
      const next = line.kind === 'removed' ? '' : String(newLine++)
      return { line, old, new: next, tokens: tokens?.[index] }
    })
  })
  return (
    <div className={styles.scroll} data-mokly-scroll="file-preview">
      <pre className={styles.code}>
        {rows.map((row, index) =>
          row.line.kind === 'hunk' ? (
            <div className={styles.hunk} key={index}>
              {row.line.text}
            </div>
          ) : (
            <div
              className={`${styles.line} ${lineClass[row.line.kind]}`}
              key={index}
            >
              <span className={styles.number}>{row.old}</span>
              <span className={styles.number}>{row.new}</span>
              <span className={styles.sign}>{signs[row.line.kind]}</span>
              <span className={styles.text}>
                {row.tokens ? (
                  <Tokens tokens={row.tokens} />
                ) : (
                  <CodeTokens line={row.line.text} />
                )}
              </span>
            </div>
          ),
        )}
      </pre>
    </div>
  )
}
