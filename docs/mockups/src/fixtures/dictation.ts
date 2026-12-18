/**
 * The dictation of the mockups: the times of a recording, and the text that
 * a recording of Cal gives in Checkout address autocomplete.
 */

/**
 * The cap of a recording: five minutes, by dictation decision 3 A. At the
 * cap the page stops the recording and sends it.
 */
export const recordingLimitSeconds = 300

/** A recording that runs, at 0:12. */
export const recordingSeconds = 12

/** A recording 15 seconds before the cap, at 4:45, which shows "0:15 left". */
export const endingSeconds = 285

/**
 * The text of the recording, as the model writes it from the speech of
 * Cal: plain sentences, with no Markdown. It fits in the two lines of the
 * field of a phone, because a view runs no script that grows the field.
 */
export const dictatedText =
  'Check the form on a small phone. The suggestions cover the postcode field.'
