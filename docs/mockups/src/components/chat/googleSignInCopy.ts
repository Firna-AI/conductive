/**
 * The steps of the sign-in card of Antigravity: the card waits for the
 * address of Google's sign-in page, shows that address with the field of
 * the code, shows a code that Google did not accept, or says that the
 * sign-in is done.
 */
export const googleSignInSteps = [
  'address',
  'code',
  'wrong-code',
  'done',
] as const

export type GoogleSignInStep = (typeof googleSignInSteps)[number]

/**
 * The words of the sign-in card of Antigravity, which only the member who
 * signs in sees. The sign-in page and its code belong to Google, so the
 * words send the member there and back with the code from Google's page.
 */
export const googleSignInCopy = {
  /** The title of the card, such as for Gemini 4 Neon. */
  title: (model: string) => `Sign in to Google to use ${model}`,
  intro:
    'Antigravity runs on your Google AI Pro or Ultra plan. You sign in once in this workspace.',
  /** The line while the cloud computer gets the address of the page. */
  preparing: 'Getting the sign-in link',
  /** The step, before and after the link to Google's sign-in page. */
  steps: {
    before: 'Open',
    link: "Google's sign-in page",
    after: ", sign in, and paste the code from Google's page.",
  },
  codeLabel: 'Code from Google',
  codePlaceholder: 'Paste the code',
  signIn: 'Sign in',
  wrongCode:
    "Google didn't accept this code. Paste it again from Google's page.",
  /** The line under the card while a message of the member waits for it. */
  waits: 'Your message runs after you sign in.',
  doneTitle: 'Signed in to Google',
  done: 'Gemini models now run in this workspace.',
} as const
