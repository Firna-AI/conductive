/**
 * What stands beside the place of a text: whether the text before it ends
 * in a word or a punctuation mark, and whether a word starts right after
 * it. A chip counts as a word on either side.
 */
export interface TextSides {
  joinsBefore: boolean
  joinsAfter: boolean
}

/**
 * Whether the text before a place ends in a word or a punctuation mark. The
 * start of a field, a space, and a new line end in none.
 */
export function endsInWord(before: string): boolean {
  return /\S$/u.test(before)
}

/** Whether the text after a place starts with a word: a letter or a number. */
export function startsWithWord(after: string): boolean {
  return /^[\p{L}\p{N}]/u.test(after)
}

/**
 * A text with one space where it would join the text beside it, as the
 * text of a dictation goes into a draft: before it after a word or a
 * punctuation mark, and after it before a word. A text that starts or ends
 * with a space gets no other space there.
 */
export function spacedText(text: string, sides: TextSides): string {
  const before = sides.joinsBefore && !/^\s/u.test(text) ? ' ' : ''
  const after = sides.joinsAfter && !/\s$/u.test(text) ? ' ' : ''
  return `${before}${text}${after}`
}
