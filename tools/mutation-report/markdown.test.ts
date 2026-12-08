import { describe, expect, it } from 'vitest'
import {
  CODE_BLOCK_CHARACTERS,
  codeBlock,
  decimal,
  inlineCode,
  joinMarkdown,
  link,
  markdownText,
  mdText,
} from './markdown.ts'

describe('report Markdown', () => {
  it('takes only Markdown and numbers as template values', () => {
    const raw = '@octocat <b>'
    expect(markdownText(mdText`a ${inlineCode(raw)} b ${2}.`)).toBe(
      'a `@octocat <b>` b 2.',
    )
    // @ts-expect-error A raw string is not Markdown, so the typecheck fails.
    expect(markdownText(mdText`a${raw}b`)).toBe('ab')
  })

  it('joins parts and writes decimals', () => {
    expect(markdownText(joinMarkdown([mdText`a`, mdText`b`], '\n\n'))).toBe(
      'a\n\nb',
    )
    expect(markdownText(decimal(2, 1))).toBe('2.0')
    expect(markdownText(decimal(2.46, 1))).toBe('2.5')
  })

  it('shows text in a code span with a fence longer than each backtick run inside', () => {
    const cases: [string, string][] = [
      ['false', '`false`'],
      ['a ` b', '``a ` b``'],
      ['a``b', '```a``b```'],
      ['`x', '`` `x ``'],
      [' x', '`  x `'],
      ['a\nb\r\nc', '`a b c`'],
      ['\u001b[32mok\u001b[39m', '`ok`'],
      ['', '` `'],
    ]
    for (const [value, expected] of cases) {
      expect(markdownText(inlineCode(value)), JSON.stringify(value)).toBe(
        expected,
      )
    }
  })

  it('shows text in a fenced block without escape codes and cuts it at its limit', () => {
    expect(
      markdownText(codeBlock('\u001b[31merror\u001b[39m\r\nat a.ts')),
    ).toBe('```text\nerror\nat a.ts\n```')
    expect(markdownText(codeBlock('a ```` b'))).toBe(
      '`````text\na ```` b\n`````',
    )
    expect(
      markdownText(codeBlock('x'.repeat(CODE_BLOCK_CHARACTERS + 25))),
    ).toBe(
      `\`\`\`text\n${'x'.repeat(CODE_BLOCK_CHARACTERS)}\n\`\`\`\n\nThe block leaves out the last 25 characters.`,
    )
    const start = 'x'.repeat(CODE_BLOCK_CHARACTERS - 1)
    expect(markdownText(codeBlock(`${start}\u{1F600} end`))).toBe(
      `\`\`\`text\n${start}\n\`\`\`\n\nThe block leaves out the last 6 characters.`,
    )
  })

  it('escapes the characters that end a link target', () => {
    expect(
      markdownText(
        link(inlineCode('src/(app)/a b.ts'), 'https://x.test/src/(app)/a b.ts'),
      ),
    ).toBe('[`src/(app)/a b.ts`](https://x.test/src/%28app%29/a%20b.ts)')
  })
})
