import { literalText } from '../../app/draft-marks'
import { endsInWord, spacedText } from '../components/chip-field/spaced-text'

/**
 * A draft text with the text of a dictation at its end, as literal text of
 * the draft, as `draft-marks.ts` says. A space goes between them when the
 * draft ends in a word, a punctuation mark, or the mark of a file, as
 * `spacedText` says.
 */
export function withDictatedEnd(draft: string, text: string): string {
  const sides = { joinsBefore: endsInWord(draft), joinsAfter: false }
  return draft + literalText(spacedText(text, sides))
}
