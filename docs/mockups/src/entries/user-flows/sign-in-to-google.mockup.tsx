import { defineUseCase } from '@mokly/mokly'

export const signInToGoogle = defineUseCase({
  title: 'Sign in to Google once',
  description:
    'The user picks a Gemini model for the first time, signs in to Google in the cloud computer of the workspace, and then runs Gemini models in another workspace with no sign-in.',
  relatedDocs: ['docs/mockups/logins.md'],
  steps: [
    {
      screenPath: 'app/google-sign-in',
      title: 'Pick Gemini 4 Neon',
      description:
        'In a new session of Checkout address autocomplete, the user picks Gemini 4 Neon High. The notice says to sign in to Google, and Send is off.',
    },
    {
      screenPath: 'app/google-sign-in/steps',
      title: 'Sign in to Google',
      description:
        "Sign in to Google starts the sign-in in the cloud computer of the workspace, which gets the link to Google's sign-in page.",
    },
    {
      screenPath: 'app/google-sign-in/steps/code',
      title: 'Paste the code',
      description:
        "The user signs in on Google's page, and pastes the code from that page into the card.",
    },
    {
      screenPath: 'app/google-sign-in/steps/done',
      title: 'Signed in',
      description:
        'The card names the Google account, and Send turns on. Gemini models now run in every workspace of the user.',
    },
    {
      screenPath: 'app/google-sign-in/second-workspace',
      title: 'Another workspace',
      description:
        'In Saved carts, the first message runs on Gemini 4 Neon High with no notice and no card, on the same sign-in.',
    },
  ],
})
