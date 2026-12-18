/**
 * The screens that the buttons of dictation lead to: Dictate at rest, the
 * recording that a press of Dictate starts, and the transcription that Stop
 * starts. × of a recording leads back to Dictate at rest.
 */
export type DictationPages = {
  idle: string
  recording: string
  /** New workspace draws no transcription, so its Stop leads nowhere. */
  transcribing?: string
}

/**
 * The screens of dictation in the chat composer, on the New workspace page,
 * and in the New workspace dialog.
 */
export const dictationPaths = {
  chat: {
    idle: 'app/composer/dictate',
    recording: 'app/composer/dictate/recording',
    transcribing: 'app/composer/dictate/transcribing',
  },
  page: {
    idle: 'app/new-workspace/dictate',
    recording: 'app/new-workspace/dictate/recording',
  },
  dialog: {
    idle: 'app/new-workspace/dialog/dictate',
    recording: 'app/new-workspace/dialog/dictate/recording',
  },
} as const satisfies Readonly<Record<string, DictationPages>>
