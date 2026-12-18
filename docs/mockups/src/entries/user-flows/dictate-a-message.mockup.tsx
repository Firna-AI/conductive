import { defineUseCase } from '@mokly/mokly'

export const dictateAMessage = defineUseCase({
  title: 'Dictate a message',
  description:
    'Cal speaks a message to the agent instead of typing it: he presses Dictate, speaks, presses Stop, then reads the text in the field before he sends it.',
  relatedDocs: ['docs/mockups/catalogue-dictation.md'],
  steps: [
    {
      screenPath: 'app/composer/dictate',
      title: 'Press Dictate',
      description:
        'In Checkout address autocomplete, the field is empty. Cal presses Dictate, just before Send. The first press asks for the microphone.',
    },
    {
      screenPath: 'app/composer/dictate/recording',
      title: 'Speak',
      description:
        'The recording runs, and Stop shows its time. × would drop it. Send waits.',
    },
    {
      screenPath: 'app/composer/dictate/transcribing',
      title: 'Press Stop',
      description:
        'The page sends the recording, and a spinner shows while it turns into text.',
    },
    {
      screenPath: 'app/composer/dictate/inserted',
      title: 'Read the text',
      description:
        'The text is in the field, with the caret after it. Cal edits it if he wants, then sends it as a typed message.',
    },
  ],
})
