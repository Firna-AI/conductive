import { defineComponent } from '@mokly/mokly'
import { DiffView } from '../../../components/files/DiffView'
import { wholeFile, type DiffHunk } from '../../../components/files/diffGaps'
import {
  addressFormDiff,
  addressFormSomeLines,
  addressFormSource,
} from '../../../fixtures/addressFormDiff'
import { seedScriptDiff } from '../../../fixtures/maskedFiles'

/** A line of a diff, as `DiffLine`: a hunk header, or a line of code. */
const diffLineSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['kind', 'text'],
  properties: {
    kind: { enum: ['hunk', 'context', 'added', 'removed'] },
    text: { type: 'string' },
  },
} as const

/** A hunk of a diff: its first old and new lines, and its lines. */
const hunkSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['start', 'lines'],
  properties: {
    start: {
      type: 'object',
      additionalProperties: false,
      required: ['old', 'new'],
      properties: {
        old: { type: 'integer', minimum: 0 },
        new: { type: 'integer', minimum: 0 },
      },
    },
    lines: { type: 'array', items: diffLineSchema },
  },
} as const

/** The whole text of an added file: the lines of its one hunk. */
function textOf(hunks: readonly DiffHunk[]): string {
  const lines = hunks.flatMap((hunk) => hunk.lines)
  return `${lines.flatMap((line) => (line.kind === 'added' ? [line.text] : [])).join('\n')}\n`
}

/** The shown lines of one gap, as `ShownLines`. */
const shownLinesSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['gap'],
  properties: {
    gap: { type: 'integer', minimum: 0 },
    down: { type: 'integer', minimum: 0 },
    up: { type: 'integer', minimum: 0 },
  },
} as const

/**
 * A unified diff, registered with Mokly. Its page shows the two hunks of
 * the change to AddressForm.tsx with the buttons of each gap. Its variants
 * show some lines of a gap, the whole file, and an added file.
 */
export const diffView = defineComponent({
  slug: 'diff-view',
  title: 'Diff view',
  description:
    'A unified diff with the old and the new line numbers, a sign for each added and removed line, and syntax colours, under the header of each hunk. It opens with Git\'s hunks. Each gap of unchanged lines that the patch leaves out has buttons on the `@@` row of the hunk under it: "Show 20 more lines down" and "Show 20 more lines up", or "Show all 7 lines" when 20 lines or fewer hide. The gap above the first hunk only expands up, and the gap below the last hunk has its own row and only expands down. Its own page shows the two hunks of the change to AddressForm.tsx: 7 lines hide above, 28 between, and 21 below.',
  relatedDocs: ['docs/mockups/catalogue-attachments-and-files.md'],
  propSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['hunks'],
    properties: {
      hunks: { type: 'array', items: hunkSchema },
      /** The whole new text. Without it, no gap has buttons. */
      newContent: { type: 'string' },
      shown: { type: 'array', items: shownLinesSchema },
    },
  } as const,
  props: { hunks: addressFormDiff, newContent: addressFormSource },
  render: (props) => (
    <DiffView
      hunks={props.hunks}
      newContent={props.newContent}
      shown={props.shown}
    />
  ),
  variants: [
    {
      slug: 'some-lines',
      title: 'Some lines shown',
      description:
        'After one press on "Show 20 more lines up" in the gap between the hunks. The 20 lines over the second hunk show as unchanged lines, with both line numbers and syntax colours. The `@@` row keeps its text above them, and 8 lines still hide, so its one button reads "Show all 8 lines".',
      props: { shown: [...addressFormSomeLines] },
    },
    {
      slug: 'whole-file',
      title: 'Whole file',
      description:
        'Every gap shows, as after Expand all in the header: the whole file, with the changed lines in their colours. Each row goes when its whole gap shows, so no `@@` row and no button is left.',
      props: { shown: wholeFile(addressFormDiff, addressFormSource) },
    },
    {
      slug: 'added-file',
      title: 'Added file',
      description:
        'A file that the branch adds. Its one hunk holds the whole file, so its `@@` row has no buttons.',
      props: { hunks: seedScriptDiff, newContent: textOf(seedScriptDiff) },
    },
  ],
})
