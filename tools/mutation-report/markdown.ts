import { stripVTControlCharacters } from 'node:util'

// Report text is Markdown that only this module makes. A value of the
// `mdText` template must be Markdown or a number, so text from a tool, a log,
// or the code of a pull request cannot reach the report without a helper
// here. The tag is not `md`: Prettier formats a template with that tag as
// Markdown, and so changes its text.

const text: unique symbol = Symbol('markdown')

export interface Markdown {
  readonly [text]: string
}

function trusted(value: string): Markdown {
  return { [text]: value }
}

export function markdownText(value: Markdown): string {
  return value[text]
}

/** The most characters that a code block keeps. */
export const CODE_BLOCK_CHARACTERS = 6_000

/**
 * Builds Markdown from literal text and values. A value that is not
 * Markdown fails the typecheck. If one still comes at run time, the
 * report leaves it out.
 */
export function mdText(
  strings: TemplateStringsArray,
  ...values: readonly (Markdown | number)[]
): Markdown {
  let result = strings[0] ?? ''
  values.forEach((value, index) => {
    result += typeof value === 'number' ? String(value) : (value[text] ?? '')
    result += strings[index + 1] ?? ''
  })
  return trusted(result)
}

export function joinMarkdown(
  parts: readonly Markdown[],
  separator: '\n' | '\n\n' | ' ' | ', ',
): Markdown {
  return trusted(parts.map(markdownText).join(separator))
}

/** A number with a fixed count of decimals, such as 2.5. */
export function decimal(value: number, digits: number): Markdown {
  return trusted(value.toFixed(digits))
}

function longestBacktickRun(value: string): number {
  let longest = 0
  for (const run of value.match(/`+/g) ?? []) {
    longest = Math.max(longest, run.length)
  }
  return longest
}

/**
 * Shows text exactly in a code span. A line break becomes a space, and the
 * fence is longer than each backtick run inside.
 */
export function inlineCode(value: string): Markdown {
  const content = stripVTControlCharacters(value).replace(/\r\n|\r|\n/g, ' ')
  const fence = '`'.repeat(longestBacktickRun(content) + 1)
  if (content.trim() === '') return trusted(`${fence}${content || ' '}${fence}`)
  // A code span drops one space at each end, so a space keeps an edge
  // backtick or an edge space.
  const padded = /^[` ]|[` ]$/.test(content) ? ` ${content} ` : content
  return trusted(`${fence}${padded}${fence}`)
}

/**
 * The last `count` characters of a text, or fewer: it does not cut a
 * character that takes two UTF-16 units.
 */
export function lastCharacters(value: string, count: number): string {
  if (value.length <= count) return value
  const start = value.length - count
  return value.slice(/[\uDC00-\uDFFF]/.test(value[start]) ? start + 1 : start)
}

/**
 * Shows text exactly in a fenced block. It keeps at most the last
 * `CODE_BLOCK_CHARACTERS` characters, where the error of a log usually is,
 * and says how many it leaves out.
 */
export function codeBlock(value: string): Markdown {
  const content = stripVTControlCharacters(value)
    .replace(/\r\n|\r/g, '\n')
    .trimEnd()
  const kept = lastCharacters(content, CODE_BLOCK_CHARACTERS)
  const fence = '`'.repeat(Math.max(3, longestBacktickRun(kept) + 1))
  const block = `${fence}text\n${kept}\n${fence}`
  const cut = content.length - kept.length
  return trusted(
    cut > 0
      ? `${block}\n\nThe block leaves out the first ${cut} characters.`
      : block,
  )
}

/** A link. The target escapes each character that ends a link target. */
export function link(label: Markdown, url: string): Markdown {
  const target = url.replace(
    /[\s()<>\\]/g,
    (character) =>
      `%${character.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`,
  )
  return trusted(`[${label[text]}](${target})`)
}
