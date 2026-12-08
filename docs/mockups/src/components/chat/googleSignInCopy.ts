/**
 * Every step of a Google sign-in: the notice that offers Sign in to Google,
 * the wait for the address of Google's sign-in page in the cloud computer
 * of a workspace, the start of a sign-in computer, that address with the
 * field of the code, a code that Google did not accept, a sign-in that
 * failed, a sign-in computer that reached its time limit, and a done
 * sign-in.
 */
export const googleSignInSteps = [
  'start',
  'address',
  'starting',
  'code',
  'wrong-code',
  'failed',
  'timed-out',
  'done',
] as const

export type GoogleSignInStep = (typeof googleSignInSteps)[number]

/** The steps of a sign-in in the cloud computer of a workspace. */
export const workspaceSignInSteps = [
  'start',
  'address',
  'code',
  'wrong-code',
  'failed',
  'done',
] as const satisfies readonly GoogleSignInStep[]

/**
 * The steps of a sign-in in a sign-in computer, a short-lived cloud
 * computer that runs only the sign-in. It needs a start of its own, and it
 * ends at its time limit.
 */
export const computerSignInSteps = [
  'start',
  'starting',
  'code',
  'wrong-code',
  'failed',
  'timed-out',
  'done',
] as const satisfies readonly GoogleSignInStep[]

/** How long a sign-in computer lives: the life of a ChatGPT device code. */
const computerMinutes = 15

/**
 * The words of the Google sign-in of Antigravity, which only the member who
 * signs in sees. The sign-in page and its code belong to Google, so the
 * words send the member there and back with the code from Google's page.
 * The member signs in once, and every workspace uses that sign-in.
 */
export const googleSignInCopy = {
  /** The title of the notice and the card, such as for Gemini 4 Neon. */
  title: (model: string) => `Sign in to Google to use ${model}`,
  intro:
    'Antigravity runs on your Google AI Pro or Ultra plan. You sign in once, for all your workspaces.',
  /** The line of the notice while the cloud computer does not run. */
  startsComputer: 'Sign in to Google also starts the cloud computer.',
  /** The action that starts the sign-in. */
  start: 'Sign in to Google',
  /** The line while the cloud computer gets the address of the page. */
  preparing: 'Getting the sign-in link',
  /** The line while a sign-in computer starts, and its hint. */
  starting: 'Starting a cloud computer for the sign-in',
  startingHint: 'This can take about a minute.',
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
  /** A failed sign-in without a cause of the Worker. */
  failed: "The sign-in didn't finish.",
  /** A sign-in computer that reached its time limit before the code. */
  timedOut: `The sign-in link expired after ${computerMinutes} minutes.`,
  tryAgain: 'Try again',
  cancel: 'Cancel',
  doneTitle: 'Signed in to Google',
  /** The words of a done sign-in, with the email that Google gave. */
  done: (email: string) =>
    `You signed in as ${email}. Gemini models now run in all your workspaces.`,
} as const
