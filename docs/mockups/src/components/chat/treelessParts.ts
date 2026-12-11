import type { AnswerPart } from '../../../../../src/chat/markdown/answer-parts'

/**
 * A file chip of an answer in a chat without a tree: a mention stays text,
 * and a path in inline code stays code. `source` is the text as the answer
 * wrote it, without backticks.
 */
function plainFile(part: Extract<AnswerPart, { kind: 'file' }>): AnswerPart {
  return part.source.startsWith('@')
    ? { kind: 'text', text: part.source }
    : { kind: 'code', text: part.source }
}

/** One part of an answer, as a chat without a tree draws it. */
function treelessPart(part: AnswerPart): AnswerPart[] {
  switch (part.kind) {
    case 'file':
      return [plainFile(part)]
    case 'mark':
      return [{ ...part, parts: withoutTree(part.parts) }]
    case 'file-link':
      // The image of a picture file keeps its part, because the chat asks
      // for its stored picture by its address. Another link to a file shows
      // its label only. No page of the mockups draws such a link there.
      return part.picture ? [part] : withoutTree(part.label)
    default:
      return [part]
  }
}

/**
 * The parts of an answer that the mockups read with their tree, as a chat
 * without a tree draws them, such as the chat of an archived workspace:
 * no file chip and no link to a file. The Markdown image of a picture file
 * stays, so its stored picture can show.
 */
export function withoutTree(parts: readonly AnswerPart[]): AnswerPart[] {
  return parts.flatMap(treelessPart)
}
